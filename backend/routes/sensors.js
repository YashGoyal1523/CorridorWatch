import express from "express";
import { getSensors, getSensorState } from "../models/sensor.js";
import { getHubs } from "../models/hub.js";
import { sensorDegradationScore, sensorStatusFromScore } from "../services/riskEngine.js";
import { resolveMappedDevice } from "./meraki.js";

const router = express.Router();

function sensorSnapshot(sensor) {
  const state = getSensorState(sensor.id);
  const score = sensorDegradationScore(state.heartbeatHistory);
  return {
    ...sensor,
    score: Number(score.toFixed(3)),
    status: sensorStatusFromScore(score),
    lastPingAt: state.lastPingAt,
    heartbeatHistory: state.heartbeatHistory,
  };
}

// GET /api/sensors/status - live 3-state status for every sensor, grouped by hub.
// The hub flagged merakiMapped also carries the real Meraki sandbox device
// (model/serial/status) so the UI can show live data instead of just a badge.
router.get("/status", async (req, res) => {
  const sensors = getSensors().map(sensorSnapshot);

  let merakiDevice = null;
  try {
    merakiDevice = await resolveMappedDevice();
  } catch {
    // Meraki unreachable/misconfigured - fall back to simulated-only hub data.
  }

  const hubs = getHubs().map((hub) => {
    const hubSensors = sensors.filter((s) => s.hubId === hub.id);
    const worst = hubSensors.reduce((acc, s) => Math.max(acc, s.score), 0);
    return {
      ...hub,
      score: Number(worst.toFixed(3)),
      status: sensorStatusFromScore(worst),
      sensors: hubSensors,
      merakiDevice: hub.merakiMapped ? merakiDevice : null,
    };
  });
  res.json({ hubs, sensors });
});

export default router;
