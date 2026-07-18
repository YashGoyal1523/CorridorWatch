import { useState } from "react";
import { simulateHubFailure, simulateHubRecover } from "../services/api";
import { IconZap, IconRotateCcw } from "./icons.jsx";

// SIMULATED FOR DEMO: operator controls for the pitch (Section 8 demo script).
export default function SimulateControls({ hubs = [] }) {
  const [busyHubId, setBusyHubId] = useState(null);

  async function trigger(hubId) {
    setBusyHubId(hubId);
    try {
      await simulateHubFailure(hubId);
    } finally {
      setBusyHubId(null);
    }
  }

  async function recover(hubId) {
    setBusyHubId(hubId);
    try {
      await simulateHubRecover(hubId);
    } finally {
      setBusyHubId(null);
    }
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h3>Simulate controls</h3>
        <span className="badge badge-simulated">Simulated trigger</span>
      </div>
      <div className="flex flex-col gap-2">
        {hubs.map((hub) => (
          <div key={hub.id} className="rounded-lg border border-hairline p-2.5">
            <span className="text-sm">{hub.name.replace("Village Hub - ", "")}</span>
            <div className="mt-2 flex gap-2">
              <button
                className="btn-danger flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap"
                disabled={busyHubId === hub.id}
                onClick={() => trigger(hub.id)}
              >
                <IconZap className="h-3.5 w-3.5" /> Simulate failure
              </button>
              <button
                className="flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap"
                disabled={busyHubId === hub.id}
                onClick={() => recover(hub.id)}
              >
                <IconRotateCcw className="h-3.5 w-3.5" /> Recover
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
