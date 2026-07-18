import { useState } from "react";
import { blinkMerakiDevice } from "../services/api";
import { IconRadio, IconZap } from "./icons.jsx";

const PRODUCT_TYPE_LABEL = {
  appliance: "Security appliance",
  switch: "Switch",
  wireless: "Wireless AP",
  camera: "Camera",
  sensor: "Sensor",
};

// Real Meraki DevNet sandbox device mapped onto "Village Hub - Mohurli" -
// shows the actual device Meraki returns and lets the operator fire a real,
// harmless blinkLeds action against real hardware, live in the demo.
export default function MerakiDevicePanel({ hub }) {
  const [blinkState, setBlinkState] = useState("idle"); // idle | loading | done | error
  const [blinkResult, setBlinkResult] = useState(null);

  const device = hub?.merakiDevice;

  async function handleBlink() {
    if (!device) return;
    setBlinkState("loading");
    try {
      const data = await blinkMerakiDevice(device.serial);
      setBlinkResult(data);
      setBlinkState("done");
      setTimeout(() => setBlinkState("idle"), 8000);
    } catch {
      setBlinkState("error");
      setTimeout(() => setBlinkState("idle"), 8000);
    }
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2">
          <IconRadio className="h-4 w-4 text-accent" /> Meraki device
        </h3>
        <span className="badge bg-accent/15 text-accent">Real sandbox device</span>
      </div>

      {!device && (
        <p className="text-sm text-ink-muted">
          No device currently mapped from the Meraki sandbox. Falls back to simulated hub data only.
        </p>
      )}

      {device && (
        <>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <div className="text-xs text-ink-muted">Model</div>
              <div className="font-medium">{device.model}</div>
            </div>
            <div>
              <div className="text-xs text-ink-muted">Type</div>
              <div className="font-medium">{PRODUCT_TYPE_LABEL[device.productType] || device.productType}</div>
            </div>
            <div className="col-span-2">
              <div className="text-xs text-ink-muted">Serial</div>
              <div className="font-mono text-xs">{device.serial}</div>
            </div>
            <div className="col-span-2">
              <div className="text-xs text-ink-muted">Firmware</div>
              <div className="text-xs text-ink-secondary">
                {device.details?.find((d) => d.name === "Running software version")?.value || "Unknown"}
              </div>
            </div>
          </div>

          <button
            onClick={handleBlink}
            disabled={blinkState === "loading"}
            className="mt-4 flex w-full items-center justify-center gap-1.5"
          >
            <IconZap className="h-3.5 w-3.5" />
            {blinkState === "loading" && "Sending blink command..."}
            {blinkState === "done" && "Blink command sent"}
            {blinkState === "error" && "Command failed - see Cisco stack log"}
            {blinkState === "idle" && "Send blink command to real device"}
          </button>

          {blinkState === "done" && blinkResult && (
            <p className="mt-2 text-xs text-ink-muted">
              Meraki accepted a {blinkResult.duration}s blink pattern for {device.serial}. This app has no camera on
              the sandbox hardware, so there's nothing to watch here - confirm it in{" "}
              <a href={device.url} target="_blank" rel="noreferrer" className="link">
                the Meraki dashboard
              </a>
              's device event log.
            </p>
          )}
        </>
      )}
    </div>
  );
}
