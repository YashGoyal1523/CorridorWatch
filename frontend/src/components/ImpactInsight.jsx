import { IconBarChart } from "./icons.jsx";

// A genuine data-driven finding (not a fabricated trend) pulled straight from
// hotspotEngine's aggregation over the synthetic dataset - the number that
// justifies *why* the herder concept's risk radius expands specifically at
// dusk/dawn instead of being flat all day.
export default function ImpactInsight({ summary }) {
  if (!summary || summary.highRiskHourSharePct == null) return null;

  return (
    <div className="card mb-8 flex items-start gap-3 border-accent/30 bg-accent/5">
      <IconBarChart className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
      <div>
        <p className="text-sm">
          <strong>{summary.highRiskHourSharePct}%</strong> of recorded conflict events (2022&ndash;23, synthetic dataset)
          happen during just 6 dusk/dawn hours a day, precisely when Corridor Watch's dynamic risk radius
          automatically widens.
        </p>
        <p className="mt-1 text-xs text-ink-secondary">
          Traditional patrol-based detection surfaces a hub failure or sighting on the next routine patrol, hours to
          days later. Corridor Watch pushes it over WebSocket the moment it happens.
        </p>
      </div>
    </div>
  );
}
