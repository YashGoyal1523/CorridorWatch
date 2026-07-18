// SIMULATED FOR DEMO - both endpoints here are operator-triggered demo
// controls (Section 8 demo script), not real sensor/GPS input. The scoring
// logic they drive (riskEngine.js) is real.
import express from "express";
import { getHubById, getHubs } from "../models/hub.js";
import { setForcedFailure, getSensors, getSensorState } from "../models/sensor.js";
import { createAlert } from "../models/alert.js";
import { sensorDegradationScore, sensorStatusFromScore, herderRiskBreakdown, isHerderAtRisk } from "../services/riskEngine.js";
import { nearestHotspotKm, computeHotspots, hourlyProfile, haversineKm, summarizeSightings, highRiskHourSharePct } from "../services/hotspotEngine.js";
import { sendWebexMessage } from "./webex.js";
import { resolveMappedDevice, blinkDevice } from "./meraki.js";
import { sendHubFailureEvent } from "./splunk.js";

const router = express.Router();

// Nominal radius (meters) of a village's "safe" everyday-activity zone before
// the buffer-zone/forest edge starts. SIMULATED FOR DEMO - a real deployment
// would derive this from GPS-surveyed corridor boundaries, not a constant.
const BASE_SAFE_RADIUS_M = 250;
const BASE_ALERT_RADIUS_M = 200;

let getIo = () => null;
function registerIo(ioGetter) {
  getIo = ioGetter;
}

// Tracks the herder's previous risk state so an alert fires once on the
// false->true transition, not on every poll while still inside the radius
// (the slider/toggle in HerderConcept re-evaluates on every change).
let wasHerderAtRisk = false;

// POST /api/simulate/hub-failure { hubId } - ramps that hub's sensors through
// amber -> red over the next few heartbeat ticks and emits a WebSocket event.
router.post("/hub-failure", (req, res) => {
  const { hubId } = req.body;
  const hub = getHubById(hubId);
  if (!hub) {
    return res.status(404).json({ error: `Unknown hubId: ${hubId}` });
  }

  setForcedFailure(hubId, true);

  const alert = createAlert({
    type: "hub_failure",
    severity: "red",
    message: `${hub.name} triggered into simulated failure`,
    meta: { hubId, merakiMapped: hub.merakiMapped },
  });

  const io = getIo();
  if (io) io.emit("hub:failure", { hubId, alert });

  // Fire-and-forget: don't block the demo's real-time WebSocket update on the
  // Webex round trip.
  sendWebexMessage(
    `🔴 **${hub.name}** just went into simulated failure (Moharli corridor). ` +
      `Device data is real (Meraki Always-On sandbox); this failure trigger is simulated for the demo.`
  ).catch((err) => console.error("[webex] failed to post hub-failure alert:", err.message));

  // Cosmetic tie-in: if this is the Meraki-mapped hub, also fire a real
  // blink-LEDs command so a genuine Meraki API call happens at the same
  // moment - it doesn't cause the real device to fail, it's just proof a
  // real call fired alongside the simulated failure.
  if (hub.merakiMapped) {
    resolveMappedDevice()
      .then((device) => device && blinkDevice(device.serial))
      .catch((err) => console.error("[meraki] failed to blink device on hub-failure:", err.message));
  }

  // Fire-and-forget: also log this failure as a real Splunk event, same
  // pattern as the Webex/Meraki tie-ins above.
  sendHubFailureEvent(hub, alert).catch((err) => console.error("[splunk] failed to log hub-failure event:", err.message));

  res.json({ ok: true, hubId, alert });
});

// POST /api/simulate/hub-recover { hubId } - clears the forced failure so the
// demo can be re-run without restarting the server.
router.post("/hub-recover", (req, res) => {
  const { hubId } = req.body;
  const hub = getHubById(hubId);
  if (!hub) {
    return res.status(404).json({ error: `Unknown hubId: ${hubId}` });
  }
  setForcedFailure(hubId, false);

  const alert = createAlert({
    type: "hub_recovered",
    severity: "green",
    message: `${hub.name} recovered from simulated failure`,
    meta: { hubId, merakiMapped: hub.merakiMapped },
  });

  const io = getIo();
  if (io) io.emit("hub:recovered", { hubId, alert });
  res.json({ ok: true, hubId, alert });
});

// POST /api/simulate/herder-position { lat, lng, hour? } - moves the
// simulated herder wearable dot and evaluates dynamic risk against the
// nearest village's safe-zone edge.
router.post("/herder-position", (req, res) => {
  const { lat, lng } = req.body;
  if (typeof lat !== "number" || typeof lng !== "number") {
    return res.status(400).json({ error: "lat and lng (numbers) are required" });
  }
  const currentHour = typeof req.body.hour === "number" ? req.body.hour : new Date().getHours();

  const hubs = getHubs();
  const distancesKm = hubs.map((hub) => ({ hub, km: haversineKm(lat, lng, hub.lat, hub.lng) }));
  const nearest = distancesKm.reduce((a, b) => (b.km < a.km ? b : a));
  const distanceToVillageM = nearest.km * 1000;
  const distanceToCorridorEdgeM = distanceToVillageM - BASE_SAFE_RADIUS_M;

  const hotspotKm = nearestHotspotKm(lat, lng);
  const breakdown = herderRiskBreakdown(BASE_ALERT_RADIUS_M, currentHour, hotspotKm);
  const radiusM = breakdown.radiusM;
  const atRisk = isHerderAtRisk(distanceToCorridorEdgeM, BASE_ALERT_RADIUS_M, currentHour, hotspotKm);

  let alert = null;
  if (atRisk && !wasHerderAtRisk) {
    alert = createAlert({
      type: "herder_risk",
      severity: "amber",
      message: `Herder within dynamic risk radius near ${nearest.hub.village}`,
      meta: { lat, lng, currentHour, hotspotKm: Number(hotspotKm.toFixed(2)), radiusM: Number(radiusM.toFixed(0)) },
    });
  }
  wasHerderAtRisk = atRisk;

  const payload = {
    lat,
    lng,
    currentHour,
    nearestVillage: nearest.hub.village,
    distanceToCorridorEdgeM: Number(distanceToCorridorEdgeM.toFixed(1)),
    nearestHotspotKm: Number(hotspotKm.toFixed(2)),
    riskRadiusM: Number(radiusM.toFixed(1)),
    riskBreakdown: {
      baseRadiusM: breakdown.baseRadiusM,
      timeMultiplier: breakdown.timeMultiplier,
      proximityMultiplier: breakdown.proximityMultiplier,
      isDuskDawn: breakdown.isDuskDawn,
      isNearHotspot: breakdown.isNearHotspot,
    },
    atRisk,
    alert,
  };

  const io = getIo();
  if (io) io.emit("herder:position", payload);

  res.json(payload);
});

// GET /api/simulate/hotspots - hotspotEngine output for the risk heatmap and
// herder concept screens (REAL LOGIC, SYNTHETIC DATA - see hotspotEngine.js).
router.get("/hotspots", (req, res) => {
  res.json({
    hotspots: computeHotspots(),
    hourly: hourlyProfile(),
    summary: { ...summarizeSightings(), highRiskHourSharePct: highRiskHourSharePct() },
  });
});

// GET /api/simulate/sensors-debug - raw score dump, handy while wiring the demo.
router.get("/sensors-debug", (req, res) => {
  const rows = getSensors().map((sensor) => {
    const state = getSensorState(sensor.id);
    const score = sensorDegradationScore(state.heartbeatHistory);
    return { id: sensor.id, hubId: sensor.hubId, score, status: sensorStatusFromScore(score) };
  });
  res.json(rows);
});

export { router, registerIo };
