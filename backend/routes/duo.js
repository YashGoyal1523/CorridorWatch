// REAL - Duo Universal Prompt (OIDC) auth flow against Duo's documented REST
// endpoints directly (no Duo SDK, per project spec). Gates the dashboard
// route; built late in the build order since it isn't the opening demo beat.
import express from "express";
import axios from "axios";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import { logEvent } from "../services/activityLog.js";

const router = express.Router();

const SESSION_COOKIE = "ps3_session";
const STATE_TTL_MS = 5 * 60 * 1000;

// In-memory only - fine for a hackathon demo, resets on server restart.
const pendingStates = new Map(); // state -> { createdAt }
const sessions = new Map(); // sessionId -> { username, authTime }

function envReady() {
  return Boolean(
    process.env.DUO_CLIENT_ID &&
      process.env.DUO_CLIENT_SECRET &&
      process.env.DUO_API_HOST &&
      process.env.DUO_REDIRECT_URI
  );
}

function signAuthorizeRequest(username, state) {
  const now = Math.floor(Date.now() / 1000);

  return jwt.sign(
    {
      iss: process.env.DUO_CLIENT_ID,
      sub: process.env.DUO_CLIENT_ID,

      aud: `https://${process.env.DUO_API_HOST}`,

      iat: now,
      exp: now + 300,

      jti: crypto.randomBytes(16).toString("hex"),

      client_id: process.env.DUO_CLIENT_ID,
      redirect_uri: process.env.DUO_REDIRECT_URI,
      response_type: "code",
      scope: "openid",

      state,
      duo_uname: username
    },

    process.env.DUO_CLIENT_SECRET,

    { algorithm: "HS512" }
  );
}
function signClientAssertion(audiencePath) {
  const now = Math.floor(Date.now() / 1000);

  return jwt.sign(
    {
      iss: process.env.DUO_CLIENT_ID,
      sub: process.env.DUO_CLIENT_ID,
      aud: `https://${process.env.DUO_API_HOST}${audiencePath}`,
      iat: now,
      exp: now + 300,
      jti: crypto.randomBytes(16).toString("hex"),
    },
    process.env.DUO_CLIENT_SECRET,
    { algorithm: "HS512" }
  );
}

function parseCookies(req) {
  const header = req.headers.cookie;
  if (!header) return {};
  return Object.fromEntries(
    header.split(";").map((pair) => {
      const idx = pair.indexOf("=");
      return [pair.slice(0, idx).trim(), decodeURIComponent(pair.slice(idx + 1).trim())];
    })
  );
}

// GET /api/duo/login?username=ranger1 - builds the Universal Prompt
// authorize URL and redirects the browser to Duo.
router.get("/login", (req, res) => {
  if (!envReady()) {
    return res.status(501).json({
      error: "Duo is not configured. Set DUO_CLIENT_ID, DUO_CLIENT_SECRET, DUO_API_HOST, DUO_REDIRECT_URI in backend/.env",
    });
  }
  const username = req.query.username;
  if (!username) {
  return res.status(400).json({
    error: "Username is required."
  });
  }
  const state = crypto.randomBytes(16).toString("hex");
  pendingStates.set(state, { createdAt: Date.now() });

  const requestJwt = signAuthorizeRequest(username, state);
  const params = new URLSearchParams({
    client_id: process.env.DUO_CLIENT_ID,
    request: requestJwt,
    response_type: "code",
  });
  const url = `https://${process.env.DUO_API_HOST}/oauth/v1/authorize?${params.toString()}`;
  console.log("DUO URL:");
  console.log(url);

  logEvent({ service: "duo", action: "GET /oauth/v1/authorize", detail: `Authorize redirect for ${username}` });

res.redirect(url);
});

// GET /api/duo/callback?duo_code=...&state=... - exchanges the code for an
// id_token via Duo's token endpoint, then starts a local session.
router.get("/callback", async (req, res) => {
  console.log("Duo callback:", req.query);

  // Change this to duo_code if the log shows Duo returns duo_code instead of code.
  const { code: duoCode, state } = req.query;

  if (!duoCode || !state || !pendingStates.has(state)) {
    return res
      .status(400)
      .send("Invalid or expired Duo login state. Please try logging in again.");
  }

  pendingStates.delete(state);

  try {
    const clientAssertion = signClientAssertion("/oauth/v1/token");

    const { data } = await axios.post(
      `https://${process.env.DUO_API_HOST}/oauth/v1/token`,
      new URLSearchParams({
        grant_type: "authorization_code",
        code: duoCode,
        redirect_uri: process.env.DUO_REDIRECT_URI,
        client_id: process.env.DUO_CLIENT_ID,
        client_assertion_type:
          "urn:ietf:params:oauth:client-assertion-type:jwt-bearer",
        client_assertion: clientAssertion,
      }),
      {
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        timeout: 10000,
      }
    );

    const claims = jwt.verify(
      data.id_token,
      process.env.DUO_CLIENT_SECRET,
      { algorithms: ["HS512"] }
    );

    const sessionId = crypto.randomBytes(24).toString("hex");

    sessions.set(sessionId, {
      username: claims.preferred_username || claims.sub,
      authTime: Date.now(),
    });

    res.cookie(SESSION_COOKIE, sessionId, {
      httpOnly: true,
      sameSite: "lax",
      maxAge: 12 * 60 * 60 * 1000,
    });

    logEvent({
      service: "duo",
      action: "POST /oauth/v1/token",
      detail: `Session started for ${sessions.get(sessionId).username}`,
    });

    res.redirect(process.env.CORS_ORIGIN || "http://localhost:5173");
  } catch (err) {
    console.error("[duo] token exchange failed:", err.response?.data || err.message);
    logEvent({ service: "duo", action: "POST /oauth/v1/token", status: "error", detail: err.message });

    res.status(502).send("Duo login failed during token exchange.");
  }
});

// GET /api/duo/session - tells the frontend whether the dashboard is unlocked.
router.get("/session", (req, res) => {
  if (!envReady()) {
    return res.json({ authenticated: false, configured: false });
  }
  const cookies = parseCookies(req);
  const session = sessions.get(cookies[SESSION_COOKIE]);
  if (!session) return res.json({ authenticated: false, configured: true });
  res.json({ authenticated: true, configured: true, username: session.username });
});

// POST /api/duo/logout
router.post("/logout", (req, res) => {
  const cookies = parseCookies(req);
  sessions.delete(cookies[SESSION_COOKIE]);
  res.setHeader("Set-Cookie", `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Max-Age=0`);
  res.json({ ok: true });
});

export { router };
