import { useEffect, useState } from "react";
import { getAlerts, getSensorStatus, getHotspots } from "../services/api";
import { useSocket } from "../hooks/useSocket";
import Logo from "../components/Logo.jsx";
import ErrorNote from "../components/ErrorNote.jsx";
import BackLink from "../components/BackLink.jsx";
import CorridorMap from "../components/CorridorMap.jsx";
import { IconAlertTriangle, IconRotateCcw } from "../components/icons.jsx";

const VILLAGES = ["Mudholi", "Bhagwanpur", "Kantapeth"];
const HIGH_RISK_HOURS = new Set([5, 6, 7, 18, 19, 20]);

// Mobile-style villager alert screen. SIMULATED FOR DEMO: no real phone/SMS
// push integration exists yet (Section 9 - LoRa/GPS is the proposed next
// step); this screen shows what a villager's phone would surface, driven by
// the same real alert/risk data as the officials dashboard.
export default function VillagerAlert() {
  const [village, setVillage] = useState(VILLAGES[0]);
  const [hubs, setHubs] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [error, setError] = useState(null);
  const [lastCheckedAt, setLastCheckedAt] = useState(null);
  const [now, setNow] = useState(Date.now());
  const [hotspots, setHotspots] = useState([]);
  const { connected, on } = useSocket();

  function refresh() {
    getSensorStatus()
      .then((d) => {
        setHubs(d.hubs);
        setError(null);
        setLastCheckedAt(Date.now());
      })
      .catch(() => setError("Can't connect right now - showing the last known status."));
    getAlerts().then(setAlerts).catch(() => {});
  }

  useEffect(() => {
    getHotspots()
      .then((d) => setHotspots(d.hotspots))
      .catch(() => {});
    refresh();
    const offFail = on("hub:failure", refresh);
    const offRecover = on("hub:recovered", refresh);
    const offHerder = on("herder:position", refresh);
    const pollId = setInterval(refresh, 5000);
    const tickId = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      offFail();
      offRecover();
      offHerder();
      clearInterval(pollId);
      clearInterval(tickId);
    };
  }, []);

  const myHub = hubs.find((h) => h.village === village);
  const relevantAlerts = alerts.filter((a) => a.meta?.hubId === myHub?.id || a.type === "herder_risk").slice(-5).reverse();

  const secondsSinceCheck = lastCheckedAt ? Math.max(0, Math.round((now - lastCheckedAt) / 1000)) : null;
  const villageHotspot = hotspots.find((h) => h.village === village);
  const rankedHotspots = [...hotspots].sort((a, b) => b.weight - a.weight);
  const hotspotRank = villageHotspot ? rankedHotspots.findIndex((h) => h.village === village) + 1 : null;
  const currentHour = new Date().getHours();
  const isHighRiskHour = HIGH_RISK_HOURS.has(currentHour);

  const statusCopy = {
    green: {
      title: "All clear",
      detail: "No active alerts near your village right now.",
      card: "border-good/40 bg-good/10",
      text: "text-good",
    },
    amber: {
      title: "Stay alert",
      detail: "A nearby sensor is degrading - rangers have been notified.",
      card: "border-warning/40 bg-warning/10",
      text: "text-warning",
    },
    red: {
      title: "Take caution",
      detail: "A hub near your village has gone offline. Avoid the buffer-zone edge until it recovers.",
      card: "border-critical/40 bg-critical/10",
      text: "text-critical",
    },
  };
  const status = statusCopy[myHub?.status || "green"];

  return (
    <div className="mx-auto min-h-screen max-w-95 bg-page p-5">
      <div className="mb-5 flex items-center justify-between">
        <BackLink to="/" className="text-xs">
          Officials dashboard
        </BackLink>
        <span className="badge badge-simulated">Phone screen</span>
      </div>

      <div className="mb-0.5 flex items-center justify-between">
        <Logo />
        <span className={`badge ${connected ? "badge-green" : "badge-red"}`}>
          <span className="relative flex h-1.5 w-1.5">
            {connected && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-good opacity-75" />}
            <span className={`relative h-1.5 w-1.5 rounded-full ${connected ? "bg-good" : "bg-critical"}`} />
          </span>
          {connected ? "Live" : "Disconnected"}
        </span>
      </div>
      <p className="mb-5 text-sm text-ink-secondary">Villager alert</p>

      <ErrorNote message={error} />

      <label className="mb-1.5 block text-xs text-ink-muted">Your village</label>
      <select value={village} onChange={(e) => setVillage(e.target.value)} className="mb-5 w-full">
        {VILLAGES.map((v) => (
          <option key={v} value={v}>
            {v}
          </option>
        ))}
      </select>

      <div key={myHub?.status || "green"} className={`card mb-4 animate-fade-in-up text-center ${status.card}`}>
        <div className="mb-3 flex items-center justify-center">
          <span className={`status-pulse inline-block h-3 w-3 rounded-full bg-current ${status.text}`} />
        </div>
        <div className={`text-2xl font-bold ${status.text}`}>{status.title}</div>
        <div className="mt-2 text-sm text-ink-secondary">{status.detail}</div>
        <div className="mt-3 border-t border-hairline pt-3 text-xs text-ink-muted">
          {isHighRiskHour ? (
            <span className="text-warning">Dusk/dawn hour - tiger activity is historically higher now</span>
          ) : (
            "Outside peak tiger activity hours (dusk/dawn)"
          )}
          {villageHotspot && (
            <span>
              {" · "}
              {village} is hotspot rank #{hotspotRank} of {hotspots.length} ({villageHotspot.count} recorded incidents, 2022-23)
            </span>
          )}
        </div>
        <div className="mt-1 text-xs text-ink-muted/70">
          {secondsSinceCheck != null ? `Monitoring status checked ${secondsSinceCheck}s ago` : "Checking monitoring status..."}
        </div>
      </div>

      {myHub && (
        <div className="mb-6 h-48 animate-fade-in overflow-hidden rounded-xl border border-hairline">
          <CorridorMap
            key={village}
            hubs={hubs}
            center={[myHub.lat, myHub.lng]}
            zoom={14}
            showLegend={false}
          />
        </div>
      )}

      <h4 className="mb-2">Recent alerts</h4>
      {relevantAlerts.length === 0 && <p className="text-sm text-ink-muted">No recent alerts for your village.</p>}
      <ul className="list-none p-0">
        {relevantAlerts.map((a, i) => (
          <li
            key={a.id}
            className="flex animate-fade-in-up gap-2.5 border-t border-hairline py-3"
            style={{ animationDelay: `${i * 60}ms` }}
          >
            {a.type === "hub_recovered" ? (
              <IconRotateCcw className="mt-0.5 h-4 w-4 shrink-0 text-good" />
            ) : (
              <IconAlertTriangle
                className={`mt-0.5 h-4 w-4 shrink-0 ${a.severity === "red" ? "text-critical" : "text-warning"}`}
              />
            )}
            <div>
              <span className={`badge badge-${a.severity}`}>{a.type.replace("_", " ")}</span>
              <div className="mt-1.5 text-sm">{a.message}</div>
              <div className="mt-0.5 text-xs text-ink-muted">{new Date(a.timestamp).toLocaleTimeString()}</div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
