# Architecture Diagrams
## Corridor Watch — Cisco Hackathon · PS3 Human-Animal Coexistence

Four diagrams, each covering a distinct view: the overall system, the primary
alert workflow, the security (Duo) flow, and the core risk-scoring logic that
makes the alerting decisions in the first place.

---

## 1. System / Component Architecture

Shows how field sensors, the village hub, the backend, the four real Cisco
integrations, and the three frontend surfaces connect.

```mermaid
flowchart LR
    subgraph FIELD["Field Layer"]
        CAM["Camera Trap"]
        PIR["PIR Motion Sensor"]
    end

    subgraph HUB["Village Hub"]
        MHUB["Meraki-connected Hub"]
    end

    subgraph BACKEND["Corridor Watch Backend (Node/Express + Socket.IO)"]
        HBG["Heartbeat Generator"]
        RE["Risk Engine\n(drift + jitter scoring)"]
        HE["Hotspot Engine\n(sighting analytics)"]
        AS["Alert Store"]
        ACT["Activity Log\n(unified Cisco-call ticker)"]
    end

    subgraph CISCO["Cisco Integrations (real APIs)"]
        MER["Meraki API"]
        WEB["Webex API"]
        DUO["Duo OIDC"]
        SPL["Splunk HEC"]
    end

    subgraph UI["Frontend (React)"]
        DASH["Officials Dashboard\n(Duo-gated)"]
        VILL["Villager View"]
        HERD["Herder Concept"]
    end

    CAM --> MHUB
    PIR --> MHUB
    MHUB --> HBG
    HBG --> RE
    HE --> RE
    RE --> AS
    AS --> ACT
    RE -.-> MER
    AS -.-> WEB
    AS -.-> SPL
    HBG -.-> SPL
    MER --> ACT
    WEB --> ACT
    SPL --> ACT
    DASH -->|"OIDC login"| DUO
    BACKEND -->|"WebSocket + REST"| DASH
    BACKEND -->|"REST"| VILL
    BACKEND -->|"REST"| HERD
```

---

## 2. Sequence — End-to-End Sensor Alert Flow

The core demo workflow: a sensor degrades, the risk engine scores it, and the
alert fans out to every channel simultaneously.

```mermaid
sequenceDiagram
    participant S as Field Sensor
    participant H as Village Hub (Meraki)
    participant BE as Backend — Risk Engine
    participant SPL as Splunk
    participant WEB as Webex
    participant DASH as Officials Dashboard
    participant VIL as Villager View

    S->>H: Heartbeat ping
    H->>BE: Forward heartbeat
    BE->>BE: Score drift + jitter (0–1)
    alt Score > 0.7 (Red)
        BE->>BE: Create Alert (hub failure)
        BE->>WEB: Post message to live space
        BE->>SPL: Ingest heartbeat snapshot
        BE-->>DASH: WebSocket "hub:failure"
        VIL->>BE: Poll for latest alerts
        BE-->>VIL: Alert returned
        DASH->>DASH: Sensor panel turns red
        VIL->>VIL: Status → "Take caution"
    else Healthy or degrading
        BE-->>DASH: WebSocket "sensors:tick"
    end
```

---

## 3. Sequence — Duo-Secured Dashboard Login (OIDC)

Documents the real sign-in flow gating the officials' dashboard — signed JWT
authorize request, redirect to Duo's Universal Prompt, and token exchange.

```mermaid
sequenceDiagram
    participant U as Official (Browser)
    participant FE as Frontend (Dashboard)
    participant BE as Backend (/api/duo)
    participant DUO as Duo Universal Prompt

    U->>FE: Open dashboard
    FE->>BE: GET /api/duo/login
    BE->>BE: Sign JWT authorize request + random state
    BE-->>U: 302 redirect to Duo
    U->>DUO: Authenticate
    DUO-->>U: 302 redirect with auth code
    U->>BE: GET /api/duo/callback?code&state
    BE->>BE: Verify state
    BE->>DUO: POST token (signed client assertion)
    DUO-->>BE: ID token
    BE->>BE: Verify signature, create session
    BE-->>U: Set-Cookie (session) + redirect
    FE->>BE: GET /api/duo/session
    BE-->>FE: { authenticated: true }
```

---

## 4. Flow — Sensor Risk Scoring & Herder Danger Radius

The core original logic: how a raw heartbeat history becomes a color status,
and how that combines with time-of-day and hotspot proximity to decide
whether a herder is actually at risk.

```mermaid
flowchart TD
    A["Heartbeat history per sensor\n(last 30 readings)"] --> B{"5+ readings?"}
    B -- No --> C["Default: Healthy"]
    B -- Yes --> D["Recent mean vs. baseline mean\n= Drift"]
    D --> E["Recent std. deviation\n= Jitter"]
    E --> F["Score = 0.6×Drift + 0.4×Jitter\n(clamped 0–1)"]
    F --> G{"Score range"}
    G -- "< 0.3" --> H["Green — Healthy"]
    G -- "0.3 – 0.7" --> I["Amber — Degrading"]
    G -- "> 0.7" --> J["Red — Failed"]
    H & I & J --> K["Hub status = worst sensor beneath it"]
    K --> L["Herder radius = Base × Dusk/Dawn multiplier × Hotspot-proximity multiplier"]
    L --> M{"Herder distance < radius?"}
    M -- Yes --> N["Trigger at-risk alert"]
    M -- No --> O["No alert"]
```

---

*All four diagrams reflect the actual implementation in `backend/services/` and
`backend/routes/` — not an idealized design. Source: `heartbeatGenerator.js`,
`riskEngine.js`, `hotspotEngine.js`, `duo.js`, `activityLog.js`.*
