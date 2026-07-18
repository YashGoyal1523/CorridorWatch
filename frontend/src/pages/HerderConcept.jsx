import { useEffect, useState } from "react";
import CorridorMap from "../components/CorridorMap.jsx";
import { Mark } from "../components/Logo.jsx";
import ErrorNote from "../components/ErrorNote.jsx";
import BackLink from "../components/BackLink.jsx";
import Switch from "../components/Switch.jsx";
import { HIGH_RISK_HOURS } from "../components/RiskHeatmap.jsx";
import { simulateHerderPosition, getHotspots, getSensorStatus } from "../services/api";

const AWAY_POINT = { lat: 20.255, lng: 79.35 }; // ~far from any village centroid

const METRICS = [
  {
    key: "nearestVillage",
    label: "Nearest village",
    value: (r) => r.nearestVillage,
    help: "The village whose safe-zone boundary is being used as the reference point for these numbers.",
  },
  {
    key: "nearestHotspotKm",
    label: "Nearest hotspot",
    value: (r) => `${r.nearestHotspotKm} km`,
    help: "Distance to the closest location with a history of sightings. Under 1.5 km, the risk radius widens.",
  },
  {
    key: "riskRadiusM",
    label: "Risk radius",
    value: (r) => `${Math.round(r.riskRadiusM)} m`,
    help: "How wide the alert band is right now, based on the time of day and hotspot distance.",
  },
  {
    key: "distanceToCorridorEdgeM",
    label: "Distance to corridor edge",
    value: (r) => `${Math.round(r.distanceToCorridorEdgeM)} m`,
    help: "How far the herder currently is past the safe-zone boundary. An alert fires once this drops inside the risk radius.",
  },
];

// Hard-edged per-hour gradient (not a smooth blend) so the slider track
// visually mirrors RiskHeatmap's dusk/dawn bars, same HIGH_RISK_HOURS data,
// just laid out along a 0-23 track instead of a bar chart.
function buildRiskGradient() {
  const stops = [];
  for (let h = 0; h < 24; h++) {
    const start = (h / 24) * 100;
    const end = ((h + 1) / 24) * 100;
    const color = HIGH_RISK_HOURS.has(h) ? "rgba(250, 178, 25, 0.55)" : "rgba(255, 255, 255, 0.1)";
    stops.push(`${color} ${start}%`, `${color} ${end}%`);
  }
  return `linear-gradient(to right, ${stops.join(", ")})`;
}
const RISK_GRADIENT = buildRiskGradient();

// SIMULATED (concept only) - no wearable hardware exists. A moving dot with
// client-side geofence logic against the real herderRiskRadius() function,
// demonstrating the Section 9 "next step: $15 LoRa + GPS module" pitch.
export default function HerderConcept() {
  const [hour, setHour] = useState(new Date().getHours());
  const [nearHotspot, setNearHotspot] = useState(false);
  const [hotspot, setHotspot] = useState(null);
  const [hubs, setHubs] = useState([]);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    getHotspots()
      .then((d) => {
        const top = [...d.hotspots].sort((a, b) => b.weight - a.weight)[0];
        setHotspot(top);
      })
      .catch(() => setError("Couldn't load hotspot data from the backend."));
    getSensorStatus().then((d) => setHubs(d.hubs)).catch(() => {});
  }, []);

  useEffect(() => {
    if (!hotspot) return;
    const point = nearHotspot ? { lat: hotspot.lat, lng: hotspot.lng } : AWAY_POINT;
    simulateHerderPosition(point.lat, point.lng, hour)
      .then((d) => {
        setResult(d);
        setError(null);
      })
      .catch(() => setError("Couldn't evaluate herder position - backend unreachable."));
  }, [hour, nearHotspot, hotspot]);

  return (
    <div className="mx-auto max-w-3xl p-8">
      <div className="mb-6 flex items-center justify-between border-b border-hairline pb-6">
        <div>
          <BackLink to="/">Officials dashboard</BackLink>
          <h2 className="mt-2 mb-1 flex items-center gap-2">
            <Mark className="h-6 w-6" /> Herder wearable concept
          </h2>
          <p className="max-w-xl text-sm text-ink-secondary">
            A wearable tag checks a herder's live position against the edge of their village's
            safe zone. That edge isn't fixed: the alert band automatically widens at dusk and
            dawn, when tiger movement is statistically highest, and again near locations with a
            known history of sightings, so the same spot in the forest can be safe at noon and
            risky at dusk.
          </p>
        </div>
        <span className="badge badge-simulated">Concept only</span>
      </div>

      <ErrorNote message={error} />

      <div className="card mb-5 grid grid-cols-2 gap-8">
        <div>
          <label className="mb-2 flex items-center justify-between text-xs text-ink-muted">
            <span>Time of day &middot; {hour}:00</span>
            {HIGH_RISK_HOURS.has(hour) && <span className="text-warning">Dusk/dawn &middot; risk radius expands</span>}
          </label>
          <input
            type="range"
            min={0}
            max={23}
            value={hour}
            onChange={(e) => setHour(Number(e.target.value))}
            className="w-full"
            style={{ background: RISK_GRADIENT }}
          />
          <div className="mt-2 flex items-center gap-1.5 text-xs text-ink-muted">
            <span className="h-2 w-2 shrink-0 rounded-xs" style={{ background: "rgba(250, 178, 25, 0.55)" }} />
            Amber bands mark dusk/dawn hours, when the risk radius auto-expands
          </div>
        </div>
        <div>
          <label className="mb-2 block text-xs text-ink-muted">Herder position</label>
          <Switch
            checked={nearHotspot}
            onChange={() => setNearHotspot((v) => !v)}
            offLabel="Away from hotspots"
            onLabel={`Near hotspot (${hotspot?.village || "..."})`}
          />
        </div>
      </div>

      <div className="mb-5 h-96 overflow-hidden rounded-xl border border-hairline">
        <CorridorMap hubs={hubs} herder={result ? { lat: result.lat, lng: result.lng, riskRadiusM: result.riskRadiusM, atRisk: result.atRisk } : null} />
      </div>

      {result && (
        <div
          className={`card ${result.atRisk ? "border-critical/40 bg-critical/10" : "border-good/40 bg-good/10"}`}
        >
          <strong className="text-sm">
            {result.atRisk ? "Herder within dynamic risk radius" : "Herder outside risk radius"}
          </strong>
          <p className="mt-1 text-xs text-ink-muted">
            {result.atRisk
              ? "The herder's distance from the safe-zone edge has dropped inside the current risk radius. This is the moment an alert would fire."
              : "The herder is currently farther from the safe-zone edge than the current risk radius, so no alert fires."}
          </p>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {METRICS.map((m) => (
              <div key={m.key}>
                <div className="text-xs text-ink-muted">{m.label}</div>
                <div className="text-sm font-medium">{m.value(result)}</div>
                <div className="mt-0.5 text-xs text-ink-muted">{m.help}</div>
              </div>
            ))}
          </div>

          {result.riskBreakdown && (
            <div className="mt-4 border-t border-hairline pt-4">
              <div className="mb-2 text-xs text-ink-muted">How this radius is calculated, live &middot; not a fixed geofence</div>
              <div className="flex flex-wrap items-center gap-2 font-mono text-sm">
                <span className="rounded-md bg-white/5 px-2 py-1">{result.riskBreakdown.baseRadiusM}m base</span>
                <span className="text-ink-muted">&times;</span>
                <span
                  className={`rounded-md px-2 py-1 ${
                    result.riskBreakdown.isDuskDawn ? "bg-warning/15 text-warning" : "bg-white/5 text-ink-muted"
                  }`}
                >
                  {result.riskBreakdown.timeMultiplier}x dusk/dawn
                </span>
                <span className="text-ink-muted">&times;</span>
                <span
                  className={`rounded-md px-2 py-1 ${
                    result.riskBreakdown.isNearHotspot ? "bg-critical/15 text-critical" : "bg-white/5 text-ink-muted"
                  }`}
                >
                  {result.riskBreakdown.proximityMultiplier}x hotspot-proximity
                </span>
                <span className="text-ink-muted">=</span>
                <span className="rounded-md bg-accent/15 px-2 py-1 text-accent">{Math.round(result.riskRadiusM)}m</span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
