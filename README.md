# Corridor Watch (PS3 - Human-Animal Coexistence)

Cisco hackathon project. 

## Run it

**Backend**
```
cd backend
# fill in real credentials as you get them
npm install
npm run dev             # http://localhost:4000
```

**Frontend** (separate terminal)
```
cd frontend
cp .env.example .env
npm install
npm run dev             # http://localhost:5173
```

Open http://localhost:5173. The Vite dev server proxies `/api/*` to the backend.

## What needs real credentials to light up

Everything runs and demos fine with `backend/.env` left blank - each integration
degrades gracefully (clear error/skip message) until you add real keys:

| Var | Where to get it | What breaks without it |
|---|---|---|
| `MERAKI_API_KEY`, `MERAKI_ORG_ID` | developer.cisco.com/meraki -> Always-On Sandbox | `/api/meraki/*` returns a config error; hub table still works on simulated sensors |
| `SPLUNK_HEC_URL`, `SPLUNK_HEC_TOKEN` | Your Splunk instance -> Settings -> Data Inputs -> HEC | `/api/splunk/ingest/*` returns a config error |
| `SPLUNK_MGMT_URL`, `SPLUNK_SEARCH_TOKEN` (optional) | Splunk search-role token | `/api/splunk/search` falls back to showing raw SPL to paste manually |
| `WEBEX_BOT_TOKEN`, `WEBEX_ROOM_ID` | developer.webex.com bot + a space it's added to | Hub-failure alerts skip the real Webex post (logged, not fatal) |
| `DUO_CLIENT_ID/SECRET`, `DUO_API_HOST` | admin.duosecurity.com -> Applications -> Universal Prompt | Dashboard login gate is bypassed with a visible warning banner |

Note: `DUO_REDIRECT_URI` must point at the **frontend's** origin
(`http://localhost:5173/api/duo/callback`), not the backend port directly -
Vite proxies it through, which keeps the session cookie on the right origin.
Register that same URL in the Duo Admin Panel.

If port 4000/5173 collide with something else already running on your
machine, change `PORT` in `backend/.env` and `VITE_BACKEND_URL` /
`vite.config.js`'s proxy target in `frontend/` to match.

## Demo flow

Quick path once both servers are up:
1. Home page shows all 4 hubs green, plus the real Meraki sandbox device panel and the Splunk panel.
2. Click "Simulate failure" on a hub in the "Simulate controls" card - watch it ramp amber -> red over ~1-2 min of heartbeat ticks (real-time via WebSocket).
3. Switch to "Cisco stack" to see the live ticker of the actual outbound Meraki/Webex/Splunk calls that failure triggered.
4. Switch to "Splunk explorer" and run "Sensor uptime" to query the real Splunk instance directly.
5. Switch to "Herder concept" - move the time slider to dusk and toggle "near hotspot" to watch the risk radius expand.
6. Switch to "Villager view" to see the simplified alert screen for a resident.
