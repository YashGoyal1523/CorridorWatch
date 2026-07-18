// REAL LOGIC, SIMULATED DATA - the math here is genuine; it runs on simulated
// heartbeats (heartbeatGenerator.js) and synthetic sightings (syntheticSightings.json).

function mean(arr) {
  if (!arr.length) return 0;
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

function median(arr) {
  if (!arr.length) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

function stdev(arr) {
  if (arr.length < 2) return 0;
  const m = mean(arr);
  const variance = mean(arr.map((v) => (v - m) ** 2));
  return Math.sqrt(variance);
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

// heartbeatHistory: array of seconds-since-last-ping, most recent last.
// Returns 0.0 (healthy) to 1.0 (imminent failure).
// Flags rising interval variance / drift, not just a missed ping.
function sensorDegradationScore(heartbeatHistory) {
  if (heartbeatHistory.length < 5) return 0.0;
  const baseline = median(heartbeatHistory.slice(0, -5));
  const recent = heartbeatHistory.slice(-5);
  const drift = (mean(recent) - baseline) / (baseline || 1);
  const jitter = stdev(recent) / (mean(recent) || 1);
  return clamp(0.6 * drift + 0.4 * jitter, 0, 1);
}

// UI status is 3-state, not 2-state:
//   score < 0.3   -> green  "healthy"
//   0.3 - 0.7     -> amber  "degrading"   <-- this is the demo moment
//   score > 0.7   -> red    "offline / simulated failure"
function sensorStatusFromScore(score) {
  if (score > 0.7) return "red";
  if (score >= 0.3) return "amber";
  return "green";
}

const HIGH_RISK_HOURS = [5, 6, 7, 18, 19, 20];
const HOTSPOT_PROXIMITY_KM = 1.5;
const TIME_MULTIPLIER = 1.6;
const PROXIMITY_MULTIPLIER = 1.4;

// Full breakdown of the dynamic risk radius formula, so the UI can show
// *why* the radius is what it is instead of just the final number.
function herderRiskBreakdown(baseRadiusM, currentHour, nearestHotspotKm) {
  const isDuskDawn = HIGH_RISK_HOURS.includes(currentHour);
  const isNearHotspot = nearestHotspotKm < HOTSPOT_PROXIMITY_KM;
  const timeMultiplier = isDuskDawn ? TIME_MULTIPLIER : 1.0;
  const proximityMultiplier = isNearHotspot ? PROXIMITY_MULTIPLIER : 1.0;
  return {
    baseRadiusM,
    isDuskDawn,
    isNearHotspot,
    timeMultiplier,
    proximityMultiplier,
    radiusM: baseRadiusM * timeMultiplier * proximityMultiplier,
  };
}

// Expands the alert radius at high-risk hours and near known hotspots.
function herderRiskRadius(baseRadiusM, currentHour, nearestHotspotKm) {
  return herderRiskBreakdown(baseRadiusM, currentHour, nearestHotspotKm).radiusM;
}

// Alert fires when herderDistanceToCorridorEdge < herderRiskRadius(...)
// instead of a single fixed polygon boundary.
function isHerderAtRisk(herderDistanceToCorridorEdgeM, baseRadiusM, currentHour, nearestHotspotKm) {
  return herderDistanceToCorridorEdgeM < herderRiskRadius(baseRadiusM, currentHour, nearestHotspotKm);
}

export { sensorDegradationScore, sensorStatusFromScore, herderRiskRadius, herderRiskBreakdown, isHerderAtRisk };
