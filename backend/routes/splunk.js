// REAL - sends real HTTP POSTs to a real Splunk HEC endpoint. Splunk instance
// itself is real; the heartbeat/sighting payloads it ingests are
// simulated/synthetic (see Section 5 of CLAUDE.md).
import express from "express";
import axios from "axios";
import https from "https";
import { getSensors, getSensorState } from "../models/sensor.js";
import { getAllSightings } from "../models/sighting.js";
import { logEvent } from "../services/activityLog.js";
import { sensorDegradationScore, sensorStatusFromScore } from "../services/riskEngine.js";

const router = express.Router();

// Local Splunk (Docker) serves a self-signed cert on both HEC (8088) and the
// management API (8089) - only relax TLS verification for localhost, never
// for a real Splunk Cloud host.
function localHttpsAgent(url) {
  const isLocal = /^https:\/\/(localhost|127\.0\.0\.1)(:|\/)/.test(url);
  return isLocal ? new https.Agent({ rejectUnauthorized: false }) : undefined;
}

// Canned SPL for the demo Splunk dashboard (Section 7 step 5). Querying these
// back requires a separate Splunk search-role token (SPLUNK_MGMT_URL /
// SPLUNK_SEARCH_TOKEN below) - HEC tokens are ingest-only and cannot run
// searches, so these are also exposed as-is for the team to paste into Splunk
// directly if the search API isn't wired up in time for the demo.
const CANNED_QUERIES = {
  sensorUptime: {
    label: "Sensor uptime",
    spl:
      'search index=ps3_heartbeats sourcetype="ps3:heartbeat" ' +
      "| stats count(eval(status!=\"red\")) as up count as total by hubId " +
      "| eval uptimePct=round(up*100/total,1)",
  },
  missingHeartbeat: {
    label: "Missing-heartbeat detection",
    spl:
      'search index=ps3_heartbeats sourcetype="ps3:heartbeat" ' +
      "| stats latest(_time) as lastSeen by sensorId " +
      "| eval secondsSinceLastSeen=now()-lastSeen " +
      "| where secondsSinceLastSeen > 90",
  },
  hotspotByTimeOfDay: {
    label: "Hotspot by time of day",
    spl:
      'search index=ps3_sightings sourcetype="ps3:sighting" ' +
      "| stats count by village, hour " +
      "| sort -count",
  },
};

function hecClient() {
  const url = process.env.SPLUNK_HEC_URL;
  const token = process.env.SPLUNK_HEC_TOKEN;
  if (!url || !token) {
    const err = new Error("SPLUNK_HEC_URL / SPLUNK_HEC_TOKEN are not set in backend/.env");
    err.status = 500;
    throw err;
  }
  return axios.create({
    baseURL: url,
    headers: {
      Authorization: `Splunk ${token}`,
      "Content-Type": "application/json",
    },
    timeout: 10000,
    httpsAgent: localHttpsAgent(url),
  });
}

async function sendToHec({ event, sourcetype, index }) {
  const payload = { event, sourcetype, time: Date.now() / 1000 };
  if (index) payload.index = index;
  return hecClient().post("/services/collector/event", payload);
}

// POST /api/splunk/event - generic forwarder, used internally by other routes
// (e.g. simulate.js on hub-failure) to log alert events into Splunk.
router.post("/event", async (req, res) => {
  try {
    const { event, sourcetype = "ps3:event", index } = req.body;
    await sendToHec({ event, sourcetype, index });
    logEvent({ service: "splunk", action: "HEC ingest", detail: `1 event -> sourcetype ${sourcetype}${index ? ` (index ${index})` : ""}` });
    res.json({ ok: true });
  } catch (err) {
    logEvent({ service: "splunk", action: "HEC ingest", status: "error", detail: err.message });
    res.status(err.status || err.response?.status || 500).json({
      error: err.message,
      details: err.response?.data,
    });
  }
});

// POST /api/splunk/ingest/sightings - bulk-sends the synthetic dataset once.
router.post("/ingest/sightings", async (req, res) => {
  try {
    const sightings = getAllSightings();
    await Promise.all(
      sightings.map((event) =>
        sendToHec({ event, sourcetype: "ps3:sighting", index: "ps3_sightings" })
      )
    );
    logEvent({ service: "splunk", action: "HEC bulk ingest", detail: `${sightings.length} sightings -> index ps3_sightings` });
    res.json({ ok: true, sent: sightings.length });
  } catch (err) {
    logEvent({ service: "splunk", action: "HEC bulk ingest", status: "error", detail: err.message });
    res.status(err.status || err.response?.status || 500).json({
      error: err.message,
      details: err.response?.data,
    });
  }
});

// Shared by POST /ingest/heartbeats (manual/on-demand) and the heartbeat
// generator's automatic 30s tick (see heartbeatGenerator.js), so both surfaces
// send the exact same payload shape through the exact same code path.
async function sendHeartbeatSnapshot() {
  const events = getSensors().map((sensor) => {
    const state = getSensorState(sensor.id);
    const score = sensorDegradationScore(state.heartbeatHistory);
    return {
      sensorId: sensor.id,
      hubId: sensor.hubId,
      lastPingAt: state.lastPingAt,
      status: sensorStatusFromScore(score),
      score: Number(score.toFixed(3)),
      heartbeatHistory: state.heartbeatHistory,
    };
  });
  await Promise.all(
    events.map((event) => sendToHec({ event, sourcetype: "ps3:heartbeat", index: "ps3_heartbeats" }))
  );
  logEvent({ service: "splunk", action: "HEC bulk ingest", detail: `${events.length} heartbeats -> index ps3_heartbeats` });
  return events.length;
}

// Fire-and-forget hub-failure event, tied in from simulate.js alongside the
// existing Webex/Meraki tie-ins. No index specified - lands in Splunk's
// default index, so it works without requiring a dedicated index to be
// created first (unlike ps3_heartbeats/ps3_sightings, which the user set up
// manually in Splunk's UI).
async function sendHubFailureEvent(hub, alert) {
  await sendToHec({ event: { hubId: hub.id, hubName: hub.name, alert }, sourcetype: "ps3:hub_failure" });
  logEvent({ service: "splunk", action: "HEC ingest", detail: `1 event -> sourcetype ps3:hub_failure` });
}

// POST /api/splunk/ingest/heartbeats - sends the current live sensor snapshot.
router.post("/ingest/heartbeats", async (req, res) => {
  try {
    const sent = await sendHeartbeatSnapshot();
    res.json({ ok: true, sent });
  } catch (err) {
    logEvent({ service: "splunk", action: "HEC bulk ingest", status: "error", detail: err.message });
    res.status(err.status || err.response?.status || 500).json({
      error: err.message,
      details: err.response?.data,
    });
  }
});

// GET /api/splunk/queries - the canned SPL for the SplunkPanel UI / demo.
router.get("/queries", (req, res) => {
  res.json(CANNED_QUERIES);
});

// GET /api/splunk/search?query=sensorUptime|missingHeartbeat|hotspotByTimeOfDay
// Runs the canned SPL via Splunk's REST search API (oneshot export). This
// needs a separate search-capable token, distinct from the HEC token.
router.get("/search", async (req, res) => {
  const key = req.query.query;
  const canned = CANNED_QUERIES[key];
  if (!canned) {
    return res.status(400).json({ error: `Unknown query key. Use one of: ${Object.keys(CANNED_QUERIES).join(", ")}` });
  }
  const mgmtUrl = process.env.SPLUNK_MGMT_URL;
  const searchToken = process.env.SPLUNK_SEARCH_TOKEN;
  if (!mgmtUrl || !searchToken) {
    return res.status(501).json({
      error:
        "Splunk search API not configured. Set SPLUNK_MGMT_URL and SPLUNK_SEARCH_TOKEN in backend/.env, or run this SPL directly in Splunk's UI.",
      spl: canned.spl,
    });
  }
  try {
    const { data } = await axios.post(
      `${mgmtUrl}/services/search/jobs/export`,
      new URLSearchParams({ search: `search ${canned.spl}`.replace("search search", "search"), output_mode: "json" }),
      {
        headers: { Authorization: `Bearer ${searchToken}` },
        timeout: 15000,
        httpsAgent: localHttpsAgent(mgmtUrl),
      }
    );
    // /services/search/jobs/export normally streams newline-delimited JSON
    // (one object per line) when there are matching rows, and axios leaves
    // that as a raw string. But a zero-row search comes back as a single JSON
    // object instead (e.g. {"preview":false,"lastrow":true}), which axios
    // auto-parses since its Content-Type is application/json - handle both.
    const rows =
      typeof data === "string"
        ? data
            .split("\n")
            .filter(Boolean)
            .map((line) => JSON.parse(line))
            .filter((entry) => entry.result)
            .map((entry) => entry.result)
        : [];
    logEvent({ service: "splunk", action: "REST search export", detail: `"${key}" -> ${rows.length} rows` });
    res.json({ label: canned.label, spl: canned.spl, results: rows });
  } catch (err) {
    logEvent({ service: "splunk", action: "REST search export", status: "error", detail: err.message });
    res.status(err.response?.status || 500).json({ error: err.message, details: err.response?.data });
  }
});

export default router;
export { sendHeartbeatSnapshot, sendHubFailureEvent };
