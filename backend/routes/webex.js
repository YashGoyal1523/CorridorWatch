// REAL - posts a real message into a real Webex space via the documented
// REST API (no SDK wrapper, per project spec).
import express from "express";
import axios from "axios";
import { logEvent } from "../services/activityLog.js";

const router = express.Router();

function isConfigured() {
  return Boolean(process.env.WEBEX_BOT_TOKEN && process.env.WEBEX_ROOM_ID);
}

async function sendWebexMessage(markdown) {
  if (!isConfigured()) {
    console.warn("[webex] WEBEX_BOT_TOKEN/WEBEX_ROOM_ID not set - skipping real Webex post:", markdown);
    return { skipped: true };
  }
  try {
    const { data } = await axios.post(
      "https://webexapis.com/v1/messages",
      { roomId: process.env.WEBEX_ROOM_ID, markdown },
      {
        headers: {
          Authorization: `Bearer ${process.env.WEBEX_BOT_TOKEN}`,
          "Content-Type": "application/json",
        },
        timeout: 10000,
      }
    );
    logEvent({ service: "webex", action: "POST /v1/messages", detail: markdown.slice(0, 80) });
    return data;
  } catch (err) {
    logEvent({ service: "webex", action: "POST /v1/messages", status: "error", detail: err.message });
    throw err;
  }
}

// POST /api/webex/notify { message } - manual trigger, handy for testing the
// integration independent of a hub-failure simulation.
router.post("/notify", async (req, res) => {
  try {
    const { message } = req.body;
    if (!message) return res.status(400).json({ error: "message is required" });
    const data = await sendWebexMessage(message);
    res.json({ ok: true, data });
  } catch (err) {
    res.status(err.response?.status || 500).json({ error: err.message, details: err.response?.data });
  }
});

router.get("/status", (req, res) => {
  res.json({ configured: isConfigured() });
});

export { router, sendWebexMessage };
