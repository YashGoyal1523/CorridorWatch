import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getSplunkQueries, runSplunkQuery } from "../services/api";
import { IconPlay } from "./icons.jsx";
import ErrorNote from "./ErrorNote.jsx";
import SplunkResultsTable from "./SplunkResultsTable.jsx";

// Pulled Splunk query results (falls back to showing the raw SPL if the
// search-role token isn't configured - see backend/routes/splunk.js).
export default function SplunkPanel() {
  const [queries, setQueries] = useState({});
  const [results, setResults] = useState({});
  const [error, setError] = useState(null);

  useEffect(() => {
    getSplunkQueries()
      .then(setQueries)
      .catch(() => setError("Couldn't load Splunk queries from the backend."));
  }, []);

  async function run(key) {
    setResults((r) => ({ ...r, [key]: { loading: true } }));
    try {
      const data = await runSplunkQuery(key);
      setResults((r) => ({ ...r, [key]: { data } }));
    } catch (err) {
      setResults((r) => ({ ...r, [key]: { error: err.response?.data || err.message } }));
    }
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-2">
        <h3>Splunk &middot; real instance</h3>
        <Link to="/splunk" className="link text-xs">
          Open full explorer &rarr;
        </Link>
      </div>
      <ErrorNote message={error} />
      <div className="flex flex-col gap-4">
        {Object.entries(queries).map(([key, q]) => (
          <div key={key} className="rounded-lg border border-hairline p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <strong className="text-sm">{q.label}</strong>
              <button className="flex items-center gap-1.5" onClick={() => run(key)}>
                <IconPlay className="h-3.5 w-3.5" /> Run
              </button>
            </div>
            <code className="block whitespace-pre-wrap text-xs text-ink-secondary">{q.spl}</code>
            {results[key]?.loading && <em className="mt-2 block text-xs text-ink-muted">Running...</em>}
            {results[key]?.error && (
              <div className="mt-2 text-xs text-warning">
                {results[key].error.error || "Search API not configured - showing SPL only."}
              </div>
            )}
            {results[key]?.data && <SplunkResultsTable rows={results[key].data.results} />}
          </div>
        ))}
      </div>
    </div>
  );
}
