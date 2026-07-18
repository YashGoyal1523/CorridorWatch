// REAL - hits the Meraki DevNet "Always-On" read-only sandbox directly via
// documented REST endpoints (no Meraki SDK/wrapper package, per project spec).
import express from "express";
import axios from "axios";
import { logEvent } from "../services/activityLog.js";

const router = express.Router();

const BASE_URL = process.env.MERAKI_BASE_URL || "https://api.meraki.com/api/v1";

function client() {
  const apiKey = process.env.MERAKI_API_KEY;
  if (!apiKey) {
    const err = new Error(
      "MERAKI_API_KEY is not set. Get the Always-On sandbox key from developer.cisco.com/meraki and add it to backend/.env"
    );
    err.status = 500;
    throw err;
  }
  return axios.create({
    baseURL: BASE_URL,
    headers: {
      "X-Cisco-Meraki-API-Key": apiKey,
      "Content-Type": "application/json",
    },
    timeout: 10000,
  });
}

// GET /organizations - real call, confirms sandbox access and discovers org id
// if MERAKI_ORG_ID isn't configured.
router.get("/organizations", async (req, res) => {
  try {
    const { data } = await client().get("/organizations");
    res.json(data);
  } catch (err) {
    res.status(err.status || err.response?.status || 500).json({
      error: err.message,
      details: err.response?.data,
    });
  }
});

async function resolveOrgId() {
  if (process.env.MERAKI_ORG_ID) return process.env.MERAKI_ORG_ID;
  const { data } = await client().get("/organizations");
  if (!data.length) throw Object.assign(new Error("No organizations visible to this API key"), { status: 404 });
  return data[0].id;
}

// GET /organizations/{orgId}/networks - real device network list
router.get("/networks", async (req, res) => {
  try {
    const orgId = await resolveOrgId();
    const { data } = await client().get(`/organizations/${orgId}/networks`);
    res.json(data);
  } catch (err) {
    res.status(err.status || err.response?.status || 500).json({
      error: err.message,
      details: err.response?.data,
    });
  }
});

// GET /organizations/{orgId}/devices - real device data: names, models, status, uplinks
router.get("/devices", async (req, res) => {
  try {
    const orgId = await resolveOrgId();
    const { data } = await client().get(`/organizations/${orgId}/devices`);
    res.json(data);
  } catch (err) {
    res.status(err.status || err.response?.status || 500).json({
      error: err.message,
      details: err.response?.data,
    });
  }
});

// Cached so the dashboard's 5s status poll doesn't hammer the sandbox API -
// the mapped device rarely changes between polls.
const MAPPED_DEVICE_TTL_MS = 30_000;
let mappedDeviceCache = { at: 0, value: null };

// Resolves the one real sandbox device mapped onto "Village Hub - Mohurli".
// Shared by GET /hub and by the sensors/status route so both surfaces agree.
async function resolveMappedDevice() {
  if (Date.now() - mappedDeviceCache.at < MAPPED_DEVICE_TTL_MS) {
    return mappedDeviceCache.value;
  }
  const orgId = await resolveOrgId();
  const { data: devices } = await client().get(`/organizations/${orgId}/devices`);
  const pinnedSerial = process.env.MERAKI_HUB_SERIAL;
  const device = pinnedSerial ? devices.find((d) => d.serial === pinnedSerial) : devices[0];
  mappedDeviceCache = { at: Date.now(), value: device || null };
  logEvent({
    service: "meraki",
    action: "GET /organizations/{orgId}/devices",
    detail: device ? `Fetched ${devices.length} device(s), mapped ${device.serial}` : `Fetched ${devices.length} device(s), none mapped`,
  });
  return device || null;
}

// GET /hub - maps one real sandbox device onto the "Village Hub - Mohurli"
// concept used throughout the UI. Picks the first device unless
// MERAKI_HUB_SERIAL pins a specific one.
router.get("/hub", async (req, res) => {
  try {
    const device = await resolveMappedDevice();

    if (!device) {
      return res.status(404).json({ error: "No sandbox device available to map to Village Hub - Mohurli" });
    }

    res.json({
      hubLabel: "Village Hub - Mohurli",
      isRealDevice: true,
      device,
    });
  } catch (err) {
    res.status(err.status || err.response?.status || 500).json({
      error: err.message,
      details: err.response?.data,
    });
  }
});

// Real, harmless physical action Meraki exposes on sandbox devices. Shared by
// POST /devices/:serial/blink and by simulate.js's hub-failure tie-in so both
// surfaces log through the same code path.
async function blinkDevice(serial) {
  try {
    const { data } = await client().post(`/devices/${serial}/blinkLeds`);
    logEvent({ service: "meraki", action: "POST /devices/{serial}/blinkLeds", detail: `Blinked LEDs on ${serial}` });
    return data;
  } catch (err) {
    logEvent({ service: "meraki", action: "POST /devices/{serial}/blinkLeds", status: "error", detail: err.message });
    throw err;
  }
}

// POST /devices/:serial/blink - real, harmless physical action Meraki exposes
// on sandbox devices. Used live in the demo to prove real API control.
router.post("/devices/:serial/blink", async (req, res) => {
  try {
    const data = await blinkDevice(req.params.serial);
    res.json(data);
  } catch (err) {
    res.status(err.status || err.response?.status || 500).json({
      error: err.message,
      details: err.response?.data,
    });
  }
});

export default router;
export { resolveMappedDevice, blinkDevice };
