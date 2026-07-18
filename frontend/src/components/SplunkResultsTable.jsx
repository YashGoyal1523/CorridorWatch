// Renders Splunk search results (array of flat row objects) as a real table
// instead of a raw JSON dump - falls back to a message if the shape is unexpected.
//
// The last column across this app's three canned queries is always the
// magnitude field (uptimePct, secondsSinceLastSeen, count), so it gets a thin
// in-cell bar sized relative to the max value in that column - a sequential,
// single-hue encoding, always paired with the exact number as text so nothing
// depends on color alone.
export default function SplunkResultsTable({ rows, maxHeightClass = "max-h-45" }) {
  if (!Array.isArray(rows) || rows.length === 0) {
    return <p className="mt-2 text-xs text-ink-muted">No results.</p>;
  }
  const columns = Object.keys(rows[0]);
  const magnitudeCol = columns[columns.length - 1];
  const magnitudeValues = rows.map((r) => Number(r[magnitudeCol]));
  const hasMagnitudeBar = columns.length > 1 && magnitudeValues.every((v) => Number.isFinite(v));
  const maxMagnitude = hasMagnitudeBar ? Math.max(...magnitudeValues, 1) : 1;

  return (
    <div className={`mt-2 ${maxHeightClass} overflow-auto rounded-md bg-page`}>
      <table className="w-full text-left text-xs">
        <thead className="sticky top-0 bg-page">
          <tr>
            {columns.map((col) => (
              <th key={col} className="border-b border-hairline px-2 py-1.5 font-medium text-ink-secondary">
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {columns.map((col) => {
                if (col === magnitudeCol && hasMagnitudeBar) {
                  const value = Number(row[col]);
                  const pct = Math.max((value / maxMagnitude) * 100, 3);
                  return (
                    <td key={col} className="border-b border-hairline px-2 py-1.5 text-ink">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-16 shrink-0 overflow-hidden rounded-full bg-white/5">
                          <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="tabular-nums">{row[col]}</span>
                      </div>
                    </td>
                  );
                }
                return (
                  <td key={col} className="border-b border-hairline px-2 py-1 text-ink">
                    {row[col]}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
