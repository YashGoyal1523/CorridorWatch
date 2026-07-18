// SIMULATED FOR DEMO: emits fake sensor pings every 30s per sensor ID.
// One sensor per hub is designated the "flaky" one so the demo has a natural
// amber/degrading candidate even before the operator hits Simulate Hub Failure.
import { getSensors, recordHeartbeat, getSensorState } from "../models/sensor.js";
import { sendHeartbeatSnapshot } from "../routes/splunk.js";

const TICK_MS = 30 * 1000;
const NOMINAL_INTERVAL_S = 30;

let timer = null;

function jitterAround(base, spreadFraction) {
  const spread = base * spreadFraction;
  return Math.max(1, base + (Math.random() * 2 - 1) * spread);
}

function tick(io) {
  const sensors = getSensors();
  sensors.forEach((sensor, index) => {
    const s = getSensorState(sensor.id);
    if (s.forcedFailure) {
      // Interval keeps growing to simulate a dying/offline sensor.
      const last = s.heartbeatHistory[s.heartbeatHistory.length - 1] || NOMINAL_INTERVAL_S;
      recordHeartbeat(sensor.id, Math.min(last * 1.6, 900));
      return;
    }
    // Every 5th sensor runs slightly noisier so degradation shows up organically.
    const isFlaky = index % 5 === 0;
    const interval = isFlaky
      ? jitterAround(NOMINAL_INTERVAL_S, 0.6)
      : jitterAround(NOMINAL_INTERVAL_S, 0.1);
    recordHeartbeat(sensor.id, interval);
  });

  if (io) {
    io.emit("sensors:tick", { at: new Date().toISOString() });
    // Best-effort: keep Splunk's ps3_heartbeats index live-updating on the same
    // 30s cadence as the real ticks. Never on the instant startup seed loop
    // (that calls tick(null) 8 times synchronously) and never allowed to
    // throw - if Splunk isn't configured/reachable, the sensor simulation
    // itself must keep running unaffected.
    sendHeartbeatSnapshot().catch((err) => console.error("[splunk] heartbeat auto-ingest failed:", err.message));
  }
}

function start(io) {
  if (timer) return;
  // Seed some history immediately so the UI isn't empty for the first 30s.
  for (let i = 0; i < 8; i += 1) tick(null);
  timer = setInterval(() => tick(io), TICK_MS);
}

function stop() {
  if (timer) clearInterval(timer);
  timer = null;
}

export { start, stop, tick };
