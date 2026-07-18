// Small inline failure indicator for a poll/fetch that errored. Deliberately
// non-blocking - callers keep showing the last known-good data underneath
// rather than replacing the UI with a full error screen.
export default function ErrorNote({ message }) {
  if (!message) return null;
  return (
    <div className="mb-4 rounded-lg border border-critical/30 bg-critical/10 px-3 py-2 text-xs text-critical">
      {message}
    </div>
  );
}
