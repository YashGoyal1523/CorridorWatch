import "dotenv/config.js";
import express from "express";
import cors from "cors";
import http from "http";

import { initSocket } from "./sockets/socketManager.js";
import * as heartbeatGenerator from "./services/heartbeatGenerator.js";
import { getAlerts } from "./models/alert.js";
import { registerIo as registerActivityIo, getEvents as getActivityEvents } from "./services/activityLog.js";

import merakiRoute from "./routes/meraki.js";
import sensorsRoute from "./routes/sensors.js";
import splunkRoute from "./routes/splunk.js";
import { router as webexRoute } from "./routes/webex.js";
import { router as duoRoute } from "./routes/duo.js";
import { router as simulateRoute, registerIo } from "./routes/simulate.js";

const app = express();
const PORT = process.env.PORT || 4000;
const CORS_ORIGIN = process.env.CORS_ORIGIN || "http://localhost:5173";

app.use(cors({ origin: CORS_ORIGIN, credentials: true }));
app.use(express.json());

app.use("/api/meraki", merakiRoute);
app.use("/api/sensors", sensorsRoute);
app.use("/api/splunk", splunkRoute);
app.use("/api/webex", webexRoute);
app.use("/api/duo", duoRoute);
app.use("/api/simulate", simulateRoute);

app.get("/api/alerts", (req, res) => {
  res.json(getAlerts());
});

// GET /api/activity - recent real calls made to Meraki/Webex/Duo/Splunk, for
// the dashboard's live "Cisco stack" ticker.
app.get("/api/activity", (req, res) => {
  res.json(getActivityEvents());
});

app.get("/api/health", (req, res) => {
  res.json({ ok: true, service: "ps3-backend" });
});

const httpServer = http.createServer(app);
const io = initSocket(httpServer, CORS_ORIGIN);
registerIo(() => io);
registerActivityIo(io);

httpServer.listen(PORT, () => {
  console.log(`PS3 backend listening on http://localhost:${PORT}`);
  heartbeatGenerator.start(io);
});
