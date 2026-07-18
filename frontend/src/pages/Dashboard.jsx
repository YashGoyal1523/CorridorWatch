import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import CorridorMap from "../components/CorridorMap.jsx";
import SensorStatusPanel from "../components/SensorStatusPanel.jsx";
import RiskHeatmap from "../components/RiskHeatmap.jsx";
import SplunkPanel from "../components/SplunkPanel.jsx";
import MerakiDevicePanel from "../components/MerakiDevicePanel.jsx";
import ImpactInsight from "../components/ImpactInsight.jsx";
import AlertBanner from "../components/AlertBanner.jsx";
import SimulateControls from "../components/SimulateControls.jsx";
import StatTiles from "../components/StatTiles.jsx";
import Logo from "../components/Logo.jsx";
import ErrorNote from "../components/ErrorNote.jsx";
import { IconAlertTriangle, IconHome, IconPawPrint, IconBarChart, IconInfo, IconActivity } from "../components/icons.jsx";
import { useSocket } from "../hooks/useSocket.js";
import { getSensorStatus, getAlerts, getHotspots } from "../services/api.js";

export default function Dashboard() {
  const [hubs, setHubs] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [herder, setHerder] = useState(null);
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState(null);
  const { connected, on } = useSocket();

  function refreshStatus() {
    getSensorStatus()
      .then((d) => {
        setHubs(d.hubs);
        setError(null);
      })
      .catch(() => setError("Couldn't reach the backend - showing last known data."));
  }
  function refreshAlerts() {
    getAlerts().then(setAlerts).catch(() => {});
  }

  useEffect(() => {
    refreshStatus();
    refreshAlerts();
    getHotspots()
      .then((d) => setSummary(d.summary))
      .catch(() => {});
    const pollId = setInterval(refreshStatus, 5000);

    const offTick = on("sensors:tick", refreshStatus);
    const offFail = on("hub:failure", () => {
      refreshStatus();
      refreshAlerts();
    });
    const offRecover = on("hub:recovered", refreshStatus);
    const offHerder = on("herder:position", (payload) => {
      setHerder(payload);
      if (payload.alert) refreshAlerts();
    });

    return () => {
      clearInterval(pollId);
      offTick();
      offFail();
      offRecover();
      offHerder();
    };
  }, []);

  const loading = hubs.length === 0;
  const merakiHub = hubs.find((h) => h.merakiMapped);

  return (
    <div className="mx-auto max-w-7xl p-6 lg:p-8">
      <header className="mb-6 flex flex-col gap-4 border-b border-hairline pb-6 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Logo />
          <p className="mt-2 text-sm text-ink-secondary">
            Moharli/Mohurli corridor &middot; 111 human deaths &middot; Chandrapur buffer zone, 2022&ndash;23
          </p>
        </div>
        <div className="flex items-center gap-5">
          <nav className="flex items-center gap-1 text-sm">
            <Link
              to="/alerts"
              className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-ink-secondary transition-colors hover:bg-white/6 hover:text-accent"
            >
              <IconAlertTriangle className="h-4 w-4" /> Alert log
            </Link>
            <Link
              to="/villager"
              className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-ink-secondary transition-colors hover:bg-white/6 hover:text-accent"
            >
              <IconHome className="h-4 w-4" /> Villager view
            </Link>
            <Link
              to="/herder"
              className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-ink-secondary transition-colors hover:bg-white/6 hover:text-accent"
            >
              <IconPawPrint className="h-4 w-4" /> Herder concept
            </Link>
            <Link
              to="/splunk"
              className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-ink-secondary transition-colors hover:bg-white/6 hover:text-accent"
            >
              <IconBarChart className="h-4 w-4" /> Splunk explorer
            </Link>
            <Link
              to="/cisco-stack"
              className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-ink-secondary transition-colors hover:bg-white/6 hover:text-accent"
            >
              <IconActivity className="h-4 w-4" /> Cisco stack
            </Link>
            <Link
              to="/about"
              className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-ink-secondary transition-colors hover:bg-white/6 hover:text-accent"
            >
              <IconInfo className="h-4 w-4" /> About
            </Link>
          </nav>
          <span className={connected ? "badge badge-green" : "badge badge-red"}>
            <span className="relative flex h-1.5 w-1.5">
              {connected && (
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-good opacity-75" />
              )}
              <span className={`relative h-1.5 w-1.5 rounded-full ${connected ? "bg-good" : "bg-critical"}`} />
            </span>
            {connected ? "Live" : "Disconnected"}
          </span>
        </div>
      </header>

      <ErrorNote message={error} />

      <StatTiles hubs={hubs} summary={summary} />

      <ImpactInsight summary={summary} />

      <AlertBanner alerts={alerts} />

      <h4 className="mb-3">Live monitoring</h4>
      <div className="mb-8 grid grid-cols-1 gap-5 lg:grid-cols-[2fr_1fr]">
        <div className="h-80 overflow-hidden rounded-xl border border-hairline lg:h-105">
          {loading ? (
            <div className="flex h-full w-full animate-pulse items-center justify-center bg-surface text-sm text-ink-muted">
              Loading corridor map&hellip;
            </div>
          ) : (
            <CorridorMap hubs={hubs} herder={herder} />
          )}
        </div>
        <div className="card overflow-hidden p-0!">
          {loading ? (
            <div className="flex h-40 animate-pulse items-center justify-center text-sm text-ink-muted">
              Loading sensor data&hellip;
            </div>
          ) : (
            <SensorStatusPanel hubs={hubs} />
          )}
        </div>
      </div>

      <h4 className="mb-3">Demo &amp; diagnostics</h4>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="card">
          <SimulateControls hubs={hubs} />
        </div>
        <div className="card">
          <RiskHeatmap currentHour={new Date().getHours()} />
        </div>
        <div className="card">
          <SplunkPanel />
        </div>
        <div className="card">
          <MerakiDevicePanel hub={merakiHub} />
        </div>
      </div>
    </div>
  );
}
