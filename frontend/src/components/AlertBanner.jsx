import { Link } from "react-router-dom";
import { IconAlertTriangle } from "./icons.jsx";

// Webex-triggered alert banner - mirrors the real Webex message posted by
// the backend (routes/webex.js) so the room and the dashboard stay in sync.
export default function AlertBanner({ alerts = [] }) {
  const latest = alerts[alerts.length - 1];
  if (!latest) return null;

  const critical = latest.severity === "red";

  return (
    <div
      // Keyed by alert id so a new alert re-triggers the entrance animation
      // instead of silently swapping text.
      key={latest.id}
      className={`mb-6 flex animate-fade-in-up items-center justify-between gap-3 rounded-xl border px-4 py-3 ${
        critical ? "border-critical/40 bg-critical/10" : "border-warning/40 bg-warning/10"
      }`}
    >
      <div className="flex items-center gap-3">
        <IconAlertTriangle className={`h-5 w-5 shrink-0 ${critical ? "text-critical" : "text-warning"}`} />
        <div>
          <span className={`badge badge-${latest.severity}`}>{latest.type.replace("_", " ")}</span>{" "}
          <strong className="text-sm">{latest.message}</strong>
          <div className="mt-0.5 text-xs text-ink-muted">
            {new Date(latest.timestamp).toLocaleTimeString()} &middot; posted to Webex space
          </div>
        </div>
      </div>
      {alerts.length > 1 && (
        <Link to="/alerts" className="link shrink-0 text-xs">
          View all ({alerts.length})
        </Link>
      )}
    </div>
  );
}
