import { useEffect, useState } from "react";
import Logo from "../components/Logo.jsx";
import BackLink from "../components/BackLink.jsx";
import ErrorNote from "../components/ErrorNote.jsx";
import SplunkResultsTable from "../components/SplunkResultsTable.jsx";
import { IconPlay, IconBarChart } from "../components/icons.jsx";
import { getSplunkQueries, runSplunkQuery } from "../services/api";

// Full-page Splunk explorer - same canned queries as the dashboard's compact
// SplunkPanel card, but with room to actually read the result table.
export default function SplunkExplorer() {
  const [queries, setQueries] = useState({});
  const [activeKey, setActiveKey] = useState(null);
  const [results, setResults] = useState({});
  const [error, setError] = useState(null);

  useEffect(() => {
    getSplunkQueries()
      .then((q) => {
        setQueries(q);
        const firstKey = Object.keys(q)[0] || null;
        setActiveKey(firstKey);
        if (firstKey) run(firstKey);
      })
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

  const active = activeKey ? queries[activeKey] : null;
  const activeResult = activeKey ? results[activeKey] : null;

  const liveStatus = activeResult?.data ? "ok" : activeResult?.error ? "error" : "pending";
  const LIVE_LABEL = { ok: "Real instance, live", error: "Real instance, last query failed", pending: "Real instance" };
  const LIVE_DOT = { ok: "bg-good", error: "bg-critical", pending: "bg-ink-muted" };

  return (
    <div className="mx-auto max-w-5xl p-6 lg:p-8">
      <header className="mb-6 flex flex-col gap-4 border-b border-hairline pb-6 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <BackLink to="/">Officials dashboard</BackLink>
          <div className="mt-2">
            <Logo />
          </div>
          <p className="mt-2 text-sm text-ink-secondary">Splunk explorer</p>
        </div>
        <span className="badge bg-white/10 text-ink-secondary">
          <span className="relative flex h-1.5 w-1.5">
            {liveStatus === "ok" && (
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-good opacity-75" />
            )}
            <span className={`relative h-1.5 w-1.5 rounded-full ${LIVE_DOT[liveStatus]}`} />
          </span>
          {LIVE_LABEL[liveStatus]}
        </span>
      </header>

      <ErrorNote message={error} />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[280px_1fr]">
        <div className="flex flex-col gap-2">
          {Object.entries(queries).map(([key, q]) => {
            const r = results[key];
            const dotClass = r?.data ? "bg-good" : r?.error ? "bg-critical" : "bg-ink-muted";
            return (
              <button
                key={key}
                onClick={() => setActiveKey(key)}
                className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-left text-sm transition-colors ${
                  activeKey === key
                    ? "border-accent bg-accent/10 text-ink"
                    : "border-hairline bg-transparent text-ink-secondary hover:bg-white/6"
                }`}
              >
                {q.label}
                <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotClass}`} />
              </button>
            );
          })}
        </div>

        <div className="card">
          {!active && (
            <div className="flex flex-col items-center gap-2 py-12 text-center">
              <IconBarChart className="h-6 w-6 animate-pulse text-ink-muted" />
              <p className="text-sm text-ink-muted">Loading queries&hellip;</p>
            </div>
          )}
          {active && (
            <>
              <div className="mb-3 flex items-center justify-between gap-2">
                <strong className="text-base">{active.label}</strong>
                <button className="flex items-center gap-1.5" onClick={() => run(activeKey)} disabled={activeResult?.loading}>
                  <IconPlay className="h-3.5 w-3.5" /> Run
                </button>
              </div>
              <code className="block whitespace-pre-wrap rounded-md bg-page p-3 text-xs text-ink-secondary">
                {active.spl}
              </code>

              {activeResult?.loading && (
                <div className="mt-4 flex items-center gap-2 text-sm text-ink-muted">
                  <IconBarChart className="h-4 w-4 animate-pulse text-accent" /> Querying real Splunk instance&hellip;
                </div>
              )}
              {activeResult?.error && (
                <div className="mt-3 text-sm text-warning">
                  {activeResult.error.error || "Search API not configured - showing SPL only."}
                </div>
              )}
              {activeResult?.data && (
                <>
                  <div className="mt-3 text-xs text-ink-muted">{activeResult.data.results?.length ?? 0} rows</div>
                  <SplunkResultsTable rows={activeResult.data.results} maxHeightClass="max-h-135" />
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
