import { useEffect, useState } from "react";
import { getHotspots } from "../services/api";
import ErrorNote from "./ErrorNote.jsx";

export const HIGH_RISK_HOURS = new Set([5, 6, 7, 18, 19, 20]);

// Live-updating (poll-refreshed) heatmap driven by riskEngine/hotspotEngine
// output: hourly conflict-weight bars plus the top village hotspots.
export default function RiskHeatmap({ currentHour }) {
  const [data, setData] = useState({ hourly: [], hotspots: [] });
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    function load() {
      getHotspots()
        .then((d) => {
          if (!cancelled) {
            setData(d);
            setError(null);
          }
        })
        .catch(() => {
          if (!cancelled) setError("Couldn't load risk data - showing last known values.");
        });
    }
    load();
    const id = setInterval(load, 15000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, []);

  const maxWeight = Math.max(1, ...data.hourly.map((h) => h.weight));

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h3>Risk heatmap &middot; time of day</h3>
        <span className="badge badge-simulated">Synthetic data</span>
      </div>

      <ErrorNote message={error} />

      <div className="flex h-22.5 items-end justify-between gap-0.5 border-b border-hairline pb-0.5">
        {data.hourly.map((h) => {
          const isNow = currentHour === h.hour;
          const isHighRisk = HIGH_RISK_HOURS.has(h.hour);
          return (
            <div key={h.hour} className="relative flex h-full max-w-6 flex-1 items-end" title={`${h.hour}:00, weight ${h.weight}`}>
              <div
                className={`w-full origin-bottom animate-grow-y rounded-t ${isHighRisk ? "bg-critical" : "bg-accent"} ${isNow ? "" : "opacity-60"}`}
                style={{ height: `${Math.max((h.weight / maxWeight) * 100, 3)}%`, animationDelay: `${h.hour * 15}ms` }}
              />
              {isNow && (
                <span className="absolute -bottom-2 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-ink" />
              )}
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex justify-between text-xs text-ink-muted">
        <span>00:00</span>
        <span>12:00</span>
        <span>23:00</span>
      </div>

      <div className="mt-3 flex gap-4 text-xs text-ink-secondary">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-xs bg-critical" /> Elevated risk (dusk/dawn)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-xs bg-accent" /> Other hours
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-1 w-1 rounded-full bg-ink" /> Now
        </span>
      </div>

      <h4 className="mt-5 mb-2">Top hotspots (synthetic sightings)</h4>
      <ul className="flex flex-col gap-1.5 text-sm">
        {data.hotspots
          .slice()
          .sort((a, b) => b.weight - a.weight)
          .map((h) => (
            <li key={h.village} className="flex items-center justify-between">
              <span>{h.village}</span>
              <span className="text-ink-muted">
                weight {h.weight} &middot; {h.count} events
              </span>
            </li>
          ))}
      </ul>
    </div>
  );
}
