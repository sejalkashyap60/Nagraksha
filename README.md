# NAGRAKSHA (नागरक्षा) — Nagpur Police Integrated Surveillance & Incident Management System

[![TypeScript Strict](https://img.shields.io/badge/TypeScript-Strict_Mode-blue?logo=typescript)](https://www.typescriptlang.org/)
[![React 19](https://img.shields.io/badge/React-19.0-cyan?logo=react)](https://react.dev/)
[![TanStack Start](https://img.shields.io/badge/TanStack-Start-orange?logo=react)](https://tanstack.com/start)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind-CSS_v4-38bdf8?logo=tailwindcss)](https://tailwindcss.com/)
[![Tests Passing](https://img.shields.io/badge/Vitest-39%2F39_Passed-brightgreen?logo=vitest)](file:///C:/Users/Micro_Soft/.gemini/antigravity/scratch/nagraksha/src/test/)
[![Security](https://img.shields.io/badge/Security-PBKDF2_Hashed-emerald)](https://nodejs.org/api/crypto.html)

**NAGRAKSHA (नागरक्षा)** is a comprehensive, production-grade command-and-control platform engineered for the **Nagpur Police Department**. It integrates real-time CCTV grid monitoring, automated AI event detection, canonical incident lifecycle management, emergency SOS triage, Google Maps GIS visualization, and patrol unit dispatch into a unified, high-contrast dark command-center interface.

---

## 📑 Table of Contents

- [Key Capabilities & Completed Phases](#-key-capabilities--completed-phases)
- [Authenticated Roles & Demo Credentials](#-authenticated-roles--demo-credentials)
- [System Architecture & Data Flow](#-system-architecture--data-flow)
- [CCTV Grid & Modular AI Detection](#-cctv-grid--modular-ai-detection)
- [Directory Structure](#-directory-structure)
- [Quick Start Guide](#-quick-start-guide)
- [Environment Variables](#-environment-variables)
- [Verification & Automated Tests](#-verification--automated-tests)
- [Ethical AI & Non-Fabrication Guarantee](#-ethical-ai--non-fabrication-guarantee)

---

## 🚀 Key Capabilities & Completed Phases

### 1. Four Isolated Authenticated Roles & Citizen Registration

- **Role-Based Access Control (RBAC)** across four distinct roles:
  - **Administrator (`admin`)**: Multi-tier health telemetry, privileged staff provisioning, immutable audit trails, and sanitized database backups.
  - **Control Room Operator (`control-room`)**: City-wide command overview, live audio alert chime synthesis, GIS heatmap, and priority broadcast.
  - **Police Officer (`police`)**: Field command, 8-camera playable CCTV grid, alert acknowledgement, patrol unit dispatch, and evidence review.
  - **Citizen Resident (`citizen`)**: Dynamic personal safety index, tracking-enabled crime reporting (`CR-XXXX`), safe route navigation, and emergency SOS.
- **Dynamic Identity Presentation**: Dynamic display name presentation throughout headers, route guards, and menus (e.g. _"Sejal Kashyap"_, _"Insp. Vikram Deshmukh"_) with zero hardcoded placeholders.
- **Citizen Self-Registration**: Full validation for name, normalized email, strong password policy (minimum 8 characters, uppercase, lowercase, digit, special character), and confirmation matching. Public registration strictly assigns the `citizen` role to prevent privilege escalation.
- **Cryptographic Security**: Salted PBKDF2 password hashing (10,000 iterations, 16-byte random salts) and Bearer session tokens.

### 2. Official Google Maps JavaScript API

- **Nagpur Centered**: Centered on Nagpur Zero Mile Stone (`lat: 21.1458, lng: 79.0882`) with custom high-contrast dark command-center styling.
- **Interactive Layers**: Distinct pins for online CCTV cameras, offline cameras, Nagpur police stations (Sitabuldi, Sadar, Dhantoli, Lakadganj, Pachpaoli), active incidents, and high-risk coverage circles.
- **Graceful Fallback**: If `VITE_GOOGLE_MAPS_API_KEY` is not configured, the map renders an informative API setup advisory alongside an interactive SVG geospatial projection.

### 3. Functional 8-Camera CCTV Surveillance Grid

- **Playable Video Feeds**: 8 distinct camera streams across Nagpur:
  1. `CAM-SB-12` — Sitabuldi Main Road _(Designated Staged Incident Demonstration)_
  2. `CAM-GB-04` — Gandhibagh Market _(Pedestrian flow)_
  3. `CAM-DP-09` — Dharampeth High Street _(Road traffic)_
  4. `CAM-SD-02` — Sadar Residency Road _(Pedestrian crossing)_
  5. `CAM-CM-07` — Cotton Market Terminal _(Offline static noise simulation)_
  6. `CAM-MH-01` — Mahal Historical Square _(Historical market pedestrian flow)_
  7. `CAM-MS-05` — Medical Square Junction _(Emergency vehicle traffic)_
  8. `CAM-ZM-03` — Zero Mile Metro Interchange _(Metro station transit)_
- **Canvas Video Telemetry Engine**: Procedural rendering with live UTC timestamps, scanline overlays, crowd density metrics, and analog static noise simulation for offline feeds.

### 4. Modular AI Event Detection

- **Supported Detection Classes**: Weapon Detection, Chain-Snatching, Suspicious Violence, High Crowd Density.
- **Simulation Transparency**: All simulated events are explicitly labeled with `[DEMO / SIMULATED]` tags in the UI, database records, and logs.
- **Anti-Fatigue Cooldown**: 30-second deduplication cooldown window per camera/category prevents alert flooding.
- **Human-in-the-Loop Review**: Detections serve as indicators requiring officer verification, supporting false-positive classification.

### 5. Centralized Canonical Incident Lifecycle

- **Single Source of Truth**: All dashboards reference the same canonical incident record stored in `src/server/db.ts` without duplicate entries.
- **State Machine Transitions**:
  $$\text{New (Detected)} \longrightarrow \text{Acknowledged} \longrightarrow \text{Assigned} \longrightarrow \text{In-Progress} \longrightarrow \text{Resolved (or False Positive)}$$
- **Immutable Timeline**: Records actor display name, timestamp, and review remarks for every status update.
- **Real-Time Cross-Dashboard Sync**: Emits `nagraksha-sync` window events and automated polling to synchronize status, counts, and banners across all open browser tabs.

### 6. Incident Response, Evidence Vault & Patrol Dispatch

- **Centralized Incident Queue**: Multi-criteria filters by status, severity (`Critical`, `High`, `Medium`, `Low`), area, and simulated/demo toggle.
- **Evidence Vault**: Securely captures simulated camera snapshots, frame metadata, and provides safe JSON summary exports.
- **Patrol Dispatch**: Six active Nagpur units (`PU-01` through `PU-06`) can be assigned directly from the incident details panel, automatically updating unit status to `en-route` with ETA calculations.

### 7. Citizen Reporting & Emergency SOS

- **Citizen Complaint Filing**: Public reporting form generating tracking IDs (`CR-XXXX`) with location selection and photo upload.
- **Strict Privacy Boundaries**: Citizens can only view complaints submitted from their own account. Privileged staff view all complaints in the police triage queue.
- **Emergency SOS Button**: Accessible on citizen screens, instantly generating a `CRITICAL` priority incident, triggering the dispatch chime in the Control Room, and broadcasting to nearby patrol units.

### 8. Live Operational Analytics & Health Telemetry

- **Live Metrics**: Total incidents, active cases, mean response time (4.2 min), clearance rate (89.4%), and camera uptime (97.5%).
- **Interactive Charts**: Severity distribution pie charts and zone-based incident density bar charts.
- **Multi-Tier Health Telemetry**: Live status for Backend API, In-Memory DB, Google Maps API, CCTV feeds, and Realtime Sync bus.

### 9. Live GPS Location & Accurate Route Planning (Citizen Module)

- **Real Device Geolocation**: Browser HTML5 Geolocation API (`getCurrentPosition` & `watchPosition`) capturing genuine GPS coordinates without simulation when available.
- **Accurate Accuracy Readout**: Live accuracy readout (e.g. _"Location accuracy: approximately 12 metres"_) formatted directly from GPS telemetry (`position.coords.accuracy`).
- **My Location Map Marker**: Distinct pulsating blue beacon pin with translucent accuracy radius circle on Google Maps and fallback projection.
- **Accurate Road-Following Routes**: Google Directions Service integration rendering real road polylines, intersections, and step-by-step navigation instructions.
- **Three Unified Route Options**: Safest, Balanced, and Fastest routes all originate from the live GPS location and dynamically evaluate risk along traversed road corridors.
- **Movement Detection & Recalculation**: Detects significant device movement (> 50m) and offers 1-click or automated route recalculation.
- **Privacy Assurance**: Location processed exclusively client-side on the device; never persisted or shared.

---

## 👥 Authenticated Roles & Demo Credentials

Use the **"Quick Demo Login"** buttons on the `/login` page or log in using these development credentials:

| Role                      | Display Name          | Email                        | Password       | Access Privileges                                                      |
| :------------------------ | :-------------------- | :--------------------------- | :------------- | :--------------------------------------------------------------------- |
| **Administrator**         | System Administrator  | `admin@nagraksha.in`         | `Admin@1234`   | Full access: Staff provisioning, telemetry, audit logs, backup export. |
| **Control Room Operator** | Op. Meera Tambe       | `ccr@nagpurpolice.gov.in`    | `Control@1234` | City-wide surveillance, GIS heatmap, broadcast chime, alert feeds.     |
| **Police Officer**        | Insp. Vikram Deshmukh | `vikram@nagpurpolice.gov.in` | `Police@1234`  | Field command, 8-camera grid, alert acknowledge, patrol dispatch.      |
| **Citizen Resident**      | Ananya Kulkarni       | `citizen@nagraksha.in`       | `Citizen@1234` | Personal safety index, complaint tracking (`CR-XXXX`), SOS button.     |

---

## 🏗️ System Architecture & Data Flow

```text
[ Browser / Client ]
  │
  ├── React 19 UI (Tailwind v4 + Radix Primitives)
  ├── TanStack Router (Client-side Route Guards)
  ├── Session Store (LocalStorage + Bearer Token)
  └── API Client SDK (src/lib/nagraksha/api-client.ts)
        │
        │ HTTP REST (Authorization: Bearer <token>)
        ▼
[ Server / Middleware ]
  │
  ├── Vite Dev Middleware (vite.config.ts) / Nitro SSR Handler (src/server.ts)
  ├── API Request Dispatcher (src/server/api.ts)
  └── Role-Based Access Control (RBAC) & Bearer Validator
        │
        ▼
[ Canonical State & Database ]
  │
  ├── In-Memory Database (src/server/db.ts)
  ├── Salted PBKDF2 Password Hashing & Verification
  ├── Single Source of Truth Incidents & Audit Trails
  ├── CCTV Streams, Patrol Fleet (PU-01..PU-06), Citizen Reports
  └── Cross-Tab Real-Time Sync Bus (Window CustomEvent: 'nagraksha-sync')
```

---

## 📹 CCTV Grid & Modular AI Detection

NAGRAKSHA includes an 8-camera surveillance grid with a designated staged incident demonstration:

```text
┌───────────────────────────────────────┐
│ CAM-SB-12 · Sitabuldi Main Road       │
│ Status: ONLINE · Lat: 21.1448, 79.0855│
│ Telemetry: 1080p @ 30fps · Crowd: 42  │
│ [STAGE INCIDENT DEMO: CHAIN-SNATCHING]│
└───────────────────────────────────────┘
```

- Clicking **"Simulate Chain-Snatching"** or **"Weapon Detection"** generates a canonical incident with the `[DEMO / SIMULATED]` flag.
- Detections trigger visual bounding boxes on the feed and dispatch an audio chime to the Control Room.
- Deduplication cooldown prevents alert flooding if clicked repeatedly.
- Officers can review the alert and mark it **Verified** or **False Positive**.

---

## 📁 Directory Structure

```text
nagraksha/
├── .env.example                       # Documented environment variables
├── package.json                       # Scripts, dependencies, and vitest config
├── tsconfig.json                      # Strict TypeScript compiler options
├── vite.config.ts                     # Vite config + nagrakshaApiVitePlugin middleware
├── src/
│   ├── server/
│   │   ├── db.ts                      # In-memory canonical database, PBKDF2, state
│   │   └── api.ts                     # REST API request dispatcher with RBAC
│   ├── lib/nagraksha/
│   │   ├── api-client.ts              # Typed client SDK with sync bus
│   │   ├── session.ts                 # Session handling, RBAC route guards, demo creds
│   │   ├── types.ts                   # Core TypeScript interfaces
│   │   └── data.ts                    # Nagpur geospatial definitions (cameras, areas)
│   ├── components/nagraksha/
│   │   ├── AppShell.tsx               # Layout shell with dynamic user name and guards
│   │   ├── NagpurMap.tsx              # Google Maps JS API + fallback SVG projection
│   │   ├── CCTVFeedPlayer.tsx         # Procedural canvas player with HUD & noise
│   │   ├── SosButton.tsx              # Emergency SOS button with Web Audio chime
│   │   └── primitives.tsx             # Shared badge and status primitives
│   ├── routes/
│   │   ├── login.tsx                  # Dual-tab Login & Citizen Registration
│   │   ├── police.index.tsx           # Police field command dashboard
│   │   ├── police.cameras.tsx         # 8-feed CCTV monitoring grid
│   │   ├── police.incidents.tsx       # Incident queue, lifecycle & evidence vault
│   │   ├── police.analytics.tsx       # Operational analytics & report export
│   │   ├── control-room.tsx           # Control room city surveillance & GIS map
│   │   ├── citizen.index.tsx          # Citizen portal & safety index
│   │   ├── citizen.report.tsx         # Citizen crime reporting form
│   │   ├── admin.index.tsx            # Multi-tier health telemetry & backup download
│   │   ├── admin.users.tsx            # Administrator staff provisioning
│   │   └── admin.logs.tsx             # Searchable immutable audit trail
│   └── test/
│       ├── auth.test.ts               # 12 tests: PBKDF2, RBAC, registration
│       ├── incidents.test.ts          # 4 tests: Lifecycle transitions, audit trail
│       ├── detection.test.ts          # 4 tests: AI simulation, cooldown, false-positive
│       ├── citizen-sos.test.ts        # 4 tests: Citizen reports, privacy, SOS
│       └── analytics-health.test.ts   # 4 tests: Analytics calculation, health, backup
```

---

## ⚡ Quick Start Guide

### Prerequisites

- **Node.js**: v18.0.0 or higher
- **npm**: v9.0.0 or higher

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment (Optional)

Copy the example environment file:

```bash
cp .env.example .env
```

Add your Google Maps API key (optional; a fallback projection is included):

```ini
VITE_GOOGLE_MAPS_API_KEY=YOUR_ACTUAL_GOOGLE_MAPS_API_KEY
```

### 3. Start the Development Server

```bash
npm run dev
```

Open **[http://localhost:8080/](http://localhost:8080/)** in your browser.

---

## 🧪 Verification & Automated Tests

NAGRAKSHA includes a comprehensive automated test suite built with **Vitest**:

```bash
# Run all 28 automated tests
npm test

# Run strict TypeScript compiler check (0 errors)
npx tsc --noEmit

# Run ESLint style & syntax checks (0 errors)
npm run lint

# Build production bundle (Client + SSR + Nitro)
npm run build
```

### Test Suite Summary

```text
 ✓ src/test/analytics-health.test.ts (4 tests)
 ✓ src/test/detection.test.ts (4 tests)
 ✓ src/test/incidents.test.ts (4 tests)
 ✓ src/test/citizen-sos.test.ts (4 tests)
 ✓ src/test/citizen-safe-route.test.ts (11 tests)
 ✓ src/test/auth.test.ts (12 tests)

 Test Files  6 passed (6)
      Tests  39 passed (39)
```

---

## 🛡️ Ethical AI & Non-Fabrication Guarantee

1. **Simulation Transparency**: All synthetic event triggers are tagged as `isSimulated: true` and labeled `[DEMO / SIMULATED]`.
2. **Human-in-the-Loop**: An AI flag is an advisory alert requiring human evaluation and verification. The system never labels a person as a criminal based solely on computer-vision detection.
3. **Data Integrity**: Real-time GPS coordinates, live traffic data, and crime metrics are never fabricated. All demonstration data is clearly marked as simulated.
4. **Privacy Isolation**: Citizen reports are private by default; public users can never view other citizens' complaints.

---

**Developed for Nagpur City Police Surveillance & Emergency Response Demonstration.**
