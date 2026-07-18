// SIMULATED FOR DEMO: sensor identities are fabricated (camera traps / PIR
// motion sensors); heartbeatGenerator.js emits fake pings for them.
import { getHubs } from "./hub.js";

const SENSOR_TYPES = ["camera_trap", "pir_motion"];

function buildSensors() {
  const sensors = [];
  getHubs().forEach((hub, hubIndex) => {
    SENSOR_TYPES.forEach((type, typeIndex) => {
      sensors.push({
        id: `${hub.id}-${type}-${typeIndex + 1}`,
        hubId: hub.id,
        type,
        lat: hub.lat + (hubIndex % 2 === 0 ? 0.0015 : -0.0015) * (typeIndex + 1),
        lng: hub.lng + (hubIndex % 2 === 0 ? -0.0015 : 0.0015) * (typeIndex + 1),
      });
    });
  });
  return sensors;
}

const SENSORS = buildSensors();

// In-memory rolling state: seconds-since-last-ping history + last-ping time, per sensor id.
const state = new Map(
  SENSORS.map((s) => [
    s.id,
    {
      heartbeatHistory: [],
      lastPingAt: null,
      forcedFailure: false, // set true by /api/simulate/hub-failure
    },
  ])
);

const MAX_HISTORY = 30;

function recordHeartbeat(sensorId, secondsSinceLastPing) {
  const s = state.get(sensorId);
  if (!s) return;
  s.heartbeatHistory.push(secondsSinceLastPing);
  if (s.heartbeatHistory.length > MAX_HISTORY) s.heartbeatHistory.shift();
  s.lastPingAt = new Date().toISOString();
}

function getSensorState(sensorId) {
  return state.get(sensorId);
}

function getSensors() {
  return SENSORS;
}

// A failure spike whose recent-vs-baseline drift is large enough to push
// sensorDegradationScore straight past the red threshold (>0.7) on the very
// next read, instead of waiting for several 30s heartbeat ticks to ramp up.
const FAILURE_SPIKE = [300, 500, 700, 850, 900];

function setForcedFailure(hubId, forced) {
  SENSORS.filter((s) => s.hubId === hubId).forEach((s) => {
    const s2 = state.get(s.id);
    s2.forcedFailure = forced;
    if (forced) {
      s2.heartbeatHistory = [...s2.heartbeatHistory, ...FAILURE_SPIKE].slice(-MAX_HISTORY);
    } else {
      // Recovery should read as healthy right away rather than waiting for the
      // ramped-up failure intervals to age out of the rolling history window.
      s2.heartbeatHistory = [];
    }
  });
}

export { getSensors, recordHeartbeat, getSensorState, setForcedFailure };
