import { IconHome, IconRadio, IconBarChart, IconHeartPulse } from "./icons.jsx";
import { useCountUp } from "../hooks/useCountUp.js";

const TONE_CLASS = { good: "text-good", warning: "text-warning", critical: "text-critical" };

function Tile({ icon: Icon, label, value, tone, sub }) {
  const toneClass = TONE_CLASS[tone] || "text-ink";
  return (
    <div className="card flex flex-col gap-2">
      <div className="flex items-center gap-2 text-ink-muted">
        <Icon className={`h-4 w-4 ${toneClass}`} />
        <span className="text-xs">{label}</span>
      </div>
      <span className={`text-3xl font-semibold tabular-nums ${toneClass}`}>{value}</span>
      {sub && <span className="text-xs text-ink-secondary">{sub}</span>}
    </div>
  );
}

// Headline numbers so the stakes and live state read at a glance, before the
// operator digs into the map/table below. `summary` is the real severity
// breakdown computed over the synthetic dataset (hotspotEngine.summarizeSightings).
export default function StatTiles({ hubs = [], summary }) {
  const hubsOnline = hubs.filter((h) => h.status !== "red").length;
  const casualties = (summary?.bySeverity?.human_injury || 0) + (summary?.bySeverity?.human_death || 0);

  const villageCount = useCountUp(hubs.length || null);
  const onlineCount = useCountUp(hubs.length ? hubsOnline : null);
  const eventCount = useCountUp(summary ? summary.totalEvents : null);
  const casualtyCount = useCountUp(summary ? casualties : null);

  return (
    <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
      <Tile icon={IconHome} label="Villages monitored" value={villageCount ?? "-"} sub="Moharli corridor" />
      <Tile
        icon={IconRadio}
        label="Hubs online"
        value={hubs.length ? `${onlineCount} / ${hubs.length}` : "-"}
        tone={hubs.length && hubsOnline < hubs.length ? "warning" : "good"}
      />
      <Tile
        icon={IconBarChart}
        label="Conflict events recorded"
        value={eventCount ?? "-"}
        sub="2022-23, synthetic dataset"
      />
      <Tile
        icon={IconHeartPulse}
        label="Human casualties"
        value={casualtyCount ?? "-"}
        tone="critical"
        sub={summary ? `${summary.bySeverity.human_death} deaths · ${summary.bySeverity.human_injury} injuries` : undefined}
      />
    </div>
  );
}
