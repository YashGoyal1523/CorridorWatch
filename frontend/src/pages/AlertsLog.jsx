import { useEffect, useMemo, useState } from "react";
import Logo from "../components/Logo.jsx";
import ErrorNote from "../components/ErrorNote.jsx";
import BackLink from "../components/BackLink.jsx";
import { IconAlertTriangle, IconRotateCcw } from "../components/icons.jsx";
import { useSocket } from "../hooks/useSocket.js";
import { getAlerts } from "../services/api.js";

const FILTERS = [
  { key: "all", label: "All" },
  { key: "hub_failure", label: "Hub failure" },
  { key: "herder_risk", label: "Herder risk" },
];

const TYPE_LABEL = {
  hub_failure: "Hub failure",
  hub_recovered: "Hub recovered",
  herder_risk: "Herder risk",
  sensor_degradation: "Sensor degradation",
};

// Full incident log - the dashboard banner and villager view only ever show
// the latest/last-5 alerts; this is the complete, filterable history the
// in-memory alert model (backend/models/alert.js) already retains.
export default function AlertsLog() {
  const [alerts, setAlerts] = useState([]);
  const [filter, setFilter] = useState("all");
  const [error, setError] = useState(null);
  const { on } = useSocket();

  function refresh() {
    getAlerts()
      .then((d) => {
        setAlerts(d);
        setError(null);
      })
      .catch(() => setError("Couldn't load the incident log - showing last known data."));
  }

  useEffect(() => {
    refresh();
    const offFail = on("hub:failure", refresh);
    const offHerder = on("herder:position", refresh);
    const pollId = setInterval(refresh, 5000);
    return () => {
      offFail();
      offHerder();
      clearInterval(pollId);
    };
  }, []);

  const filtered = useMemo(() => {
    const ordered = [...alerts].reverse();
    if (filter === "all") return ordered;
    return ordered.filter((a) => a.type === filter);
  }, [alerts, filter]);

  const counts = useMemo(() => {
    const c = { all: alerts.length, hub_failure: 0, herder_risk: 0 };
    alerts.forEach((a) => {
      if (c[a.type] != null) c[a.type] += 1;
    });
    return c;
  }, [alerts]);

  return (
    <div className="mx-auto max-w-4xl p-6 lg:p-8">
      <header className="mb-6 flex flex-col gap-4 border-b border-hairline pb-6 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <BackLink to="/">Officials dashboard</BackLink>
          <div className="mt-2">
            <Logo />
          </div>
          <p className="mt-2 text-sm text-ink-secondary">
            Full incident history &middot; {alerts.length} event{alerts.length === 1 ? "" : "s"} this session
          </p>
        </div>
      </header>

      <ErrorNote message={error} />

      <div className="mb-5 inline-flex flex-wrap gap-1 rounded-lg border border-hairline bg-surface p-1">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`border-none px-3 py-1.5 text-sm transition-colors ${
              filter === f.key
                ? "bg-accent text-white"
                : "bg-transparent text-ink-secondary hover:bg-white/6 hover:text-ink"
            }`}
          >
            {f.label} <span className={filter === f.key ? "text-white/70" : "text-ink-muted"}>({counts[f.key] ?? 0})</span>
          </button>
        ))}
      </div>

      <div className="card p-0!">
        {filtered.length === 0 && (
          <p className="p-6 text-center text-sm text-ink-muted">No {filter === "all" ? "" : TYPE_LABEL[filter].toLowerCase() + " "}alerts yet.</p>
        )}
        <ul className="list-none p-0">
          {filtered.map((a) => (
            <li key={a.id} className="flex gap-3 border-b border-hairline p-4 last:border-b-0">
              {a.type === "hub_recovered" ? (
                <IconRotateCcw className="mt-0.5 h-5 w-5 shrink-0 text-good" />
              ) : (
                <IconAlertTriangle
                  className={`mt-0.5 h-5 w-5 shrink-0 ${a.severity === "red" ? "text-critical" : "text-warning"}`}
                />
              )}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`badge badge-${a.severity}`}>{TYPE_LABEL[a.type] || a.type}</span>
                  <span className="text-xs text-ink-muted">{new Date(a.timestamp).toLocaleString()}</span>
                </div>
                <div className="mt-1.5 text-sm">{a.message}</div>
                {a.type === "herder_risk" && (
                  <div className="mt-1 text-xs text-ink-muted">
                    nearest hotspot {a.meta.hotspotKm} km &middot; risk radius {a.meta.radiusM} m &middot; hour {a.meta.currentHour}:00
                  </div>
                )}
                {a.type === "hub_failure" && a.meta.merakiMapped && (
                  <div className="mt-1 text-xs text-ink-muted">Real Meraki sandbox device</div>
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
