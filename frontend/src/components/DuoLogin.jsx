import { useEffect, useState } from "react";
import { getDuoSession } from "../services/api";
import { Mark } from "./Logo.jsx";
import ErrorNote from "./ErrorNote.jsx";

// Gates the officials Dashboard behind a real Duo MFA prompt.
export default function DuoLogin({ children }) {
  const [session, setSession] = useState(null);
  const [username, setUsername] = useState("");
  const [error, setError] = useState(null);

  useEffect(() => {
    getDuoSession()
      .then(setSession)
      .catch(() =>
        setSession({
          authenticated: false,
          configured: false,
        })
      );
  }, []);

  if (session === null) {
    return (
      <div className="p-10 text-sm text-ink-muted">
        Checking session...
      </div>
    );
  }

  if (session.authenticated) {
    return children;
  }

  if (!session.configured) {
    return (
      <div>
        <div className="border-b border-warning/30 bg-warning/10 px-4 py-2 text-center text-xs text-warning">
          Duo MFA not configured (backend/.env) - login gate is bypassed for development.
        </div>
        {children}
      </div>
    );
  }

  function handleLogin() {
    if (!username.trim()) {
      setError("Please enter your Duo username.");
      return;
    }

    window.location.href = `/api/duo/login?username=${encodeURIComponent(
      username.trim()
    )}`;
  }

  return (
    <div className="flex h-screen items-center justify-center p-8">
      <div className="card max-w-105 text-center">
        <Mark className="mx-auto mb-3 h-10 w-10" />

        <h2 className="mb-2">Corridor Watch</h2>

        <p className="mb-1 text-sm font-medium text-ink-secondary">
          Officials Login
        </p>

        <p className="mb-6 text-sm text-ink-muted">
          This dashboard is gated behind Duo MFA. Rangers and forest officials
          authenticate here before viewing live sensor and risk data.
        </p>

        <ErrorNote message={error} />

        <input
          type="text"
          placeholder="Enter your Duo username"
          value={username}
          onChange={(e) => {
            setUsername(e.target.value);
            if (error) setError(null);
          }}
          className="mb-4 w-full"
        />

        <button
          onClick={handleLogin}
          className="btn-primary w-full py-2.5 text-base"
        >
          Log in with Duo
        </button>
      </div>
    </div>
  );
}