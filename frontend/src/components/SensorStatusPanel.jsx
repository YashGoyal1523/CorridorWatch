const STATUS_LABEL = { green: "Healthy", amber: "Degrading", red: "Offline" };

// Live node health list (green / amber / red), 3-state per Section 4.1.
export default function SensorStatusPanel({ hubs = [] }) {
  return (
    <div>
      <h3 className="border-b border-hairline px-5 py-4">Sensor / hub health</h3>
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="text-left text-xs text-ink-muted">
            <th className="px-5 py-2 font-medium">Hub</th>
            <th className="px-5 py-2 font-medium">Status</th>
            <th className="px-5 py-2 text-right font-medium">Score</th>
          </tr>
        </thead>
        <tbody>
          {hubs.map((hub) => (
            <tr key={hub.id} className="border-t border-hairline">
              <td className="px-5 py-2.5">
                <div className="flex items-center gap-1.5 whitespace-nowrap">
                  {hub.name.replace("Village Hub - ", "")}
                  {hub.merakiMapped && <span className="badge bg-accent/15 text-accent">Real device</span>}
                </div>
                <div className="text-xs text-ink-muted">{hub.village}</div>
              </td>
              <td className="px-5 py-2.5">
                <span className={`badge badge-${hub.status}`}>{STATUS_LABEL[hub.status]}</span>
              </td>
              <td className="px-5 py-2.5 text-right text-ink-secondary">{hub.score?.toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
