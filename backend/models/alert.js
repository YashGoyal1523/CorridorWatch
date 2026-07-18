// In-memory alert log. Populated by simulate.js (hub failures) and
// riskEngine-driven herder risk events; read by the dashboard and Splunk route.
const MAX_ALERTS = 500;

let nextId = 1;
const ALERTS = [];

function createAlert({ type, severity, message, meta = {} }) {
  const alert = {
    id: nextId++,
    type, // "sensor_degradation" | "hub_failure" | "herder_risk"
    severity, // "amber" | "red"
    message,
    meta,
    timestamp: new Date().toISOString(),
  };
  ALERTS.push(alert);
  if (ALERTS.length > MAX_ALERTS) ALERTS.shift();
  return alert;
}

function getAlerts() {
  return ALERTS;
}

export { createAlert, getAlerts };
