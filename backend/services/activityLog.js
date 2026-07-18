// In-memory log of real outbound calls to the four Cisco-owned integrations
// (Meraki, Webex, Duo, Splunk). Purely observational - lets the UI show a
// live "this really is hitting real APIs" ticker instead of four disconnected
// demo cards.
const MAX_EVENTS = 100;

let nextId = 1;
const events = [];
let ioRef = null;

function registerIo(io) {
  ioRef = io;
}

// service: "meraki" | "webex" | "splunk" | "duo"
// status: "ok" | "error"
function logEvent({ service, action, status = "ok", detail }) {
  const event = {
    id: nextId++,
    service,
    action,
    status,
    detail,
    timestamp: new Date().toISOString(),
  };
  events.push(event);
  if (events.length > MAX_EVENTS) events.shift();
  if (ioRef) ioRef.emit("integration:event", event);
  return event;
}

function getEvents() {
  return events;
}

export { registerIo, logEvent, getEvents };
