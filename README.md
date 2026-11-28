# GoBus LK – Intelligent Public Transportation Assistant

**Less Waiting. Smarter Travelling.**

> **Hackathon:** MLH Campus Hack Days SEUSL 2026  
> **Problem Statement:** 06 – Improving Public Transportation  
> **Sector:** Transportation & Mobility  
> **Repository:** https://github.com/haff123/GoBus-LK.git

---

## Project Overview

**GoBus LK** is a practical public transportation web application built for Sri Lankan commuters. It helps passengers search bus routes, compare estimated arrival times and LKR fares, identify driver-reported delays, track simulated bus positions on an interactive map, and receive smart journey recommendations—reducing unnecessary roadside waiting.

## Problem Statement

Passengers struggle to access reliable information about public transport routes, arrival times, and delays. Without clear visibility into bus schedules or traffic disruptions, commuters waste time waiting at bus stops and cannot easily compare alternative routes.

## Proposed Solution

GoBus LK connects **Passenger** and **Driver** workflows in a lightweight, mobile-first React application:
- Passengers search direct routes across 11 Eastern Province corridor stops and receive deterministic ETA, fare, and crowd comparisons.
- Drivers report their current stop, journey status, delays, and crowd levels, which immediately synchronize across browser tabs via `localStorage` and trigger updated passenger recommendations.

---

## Key Features (Implemented)

- **Landing Page (`/`):** Hero section with local SVG illustration, reusable journey search form, features overview, 3-step workflow, and commuter benefits.
- **Passenger Dashboard (`/find-bus`):** URL query search (`?from=...&to=...`), 30-second periodic ETA refresh, sorting (`Recommended`, `Earliest`, `Fastest`, `Lowest Fare`, `Least Crowded`), filtering (`All`, `Express`, `Local`, `On-Time`), expandable route stop details, `DelayAlert`, and `RecommendationCard`.
- **Driver Dashboard (`/driver`):** Bus selector, journey lifecycle controls (`Start`, `End`, `Cancel`), forward-only active stop progression with visual timeline, delay presets & custom input (`0–180` min) with reasons, crowd level controls (`Low`, `Medium`, `Full`), and `Reset Demo Data` confirmation.
- **Simulated Bus Tracking (`/track-bus`):** Interactive Leaflet + OpenStreetMap map with custom `divIcon` markers (On-Time Green, Delayed Amber, Selected Blue, Bus Stops Navy), illustrative stop-to-stop route polylines, `MapLegend`, `RouteTimeline` fallback, and `ErrorBoundary` resilience.
- **GoBus Journey Guardian (`/journey-guardian`):** Proactive journey planning with **Smart Leave Now** (manual walk + buffer countdowns), **Arrive Before Mode** (`Asia/Colombo` deadline filtering), **Smart Budget** (LKR cap), **Student Travel Mode** (early-arrival margins), **Automatic Journey Replanning** with explicit `Use This Alternative` confirmation, and dismissible in-app `JourneyAlert`s.
- **Multi-Bus Transfer Planner (`/journey-planner`):** Time-dependent direct + 1-transfer routing (e.g., Sammanthurai → Kalmunai → Oluvil) with configurable transfer buffer, missed-connection detection, and boarded-leg preservation.
- **GoBus Smart Booking & Checkout (`/book-bus`, `/bus/:tripId`, `/booking/:tripId`, `/booking/:tripId/payment`, `/booking-success/:bookingId`, `/my-bookings`, `/ticket/:ticketId`):** 10 bookable sample buses, segment-based interactive 2x2 seat selection, passenger checkout, 4 payment options (`Demo Card`, `Demo QR`, `Demo Bank Transfer`, `Pay on Boarding`), printable receipts, digital QR tickets, and atomic Smart Rebooking.
- **Passenger Authentication & Driver QR Scanner (`/login`, `/register`, `/driver/scan-ticket`):** Optional Supabase passenger accounts and driver QR/manual ticket verification with `Pay on Boarding` collection and boarding confirmation.
- **Smart QR Bus Stops (`/qr-stops`, `/stop/:stopId`):** Dynamic stop departure boards and downloadable/printable QR code posters (`qrcode`).
- **ETA Reliability & Service Alerts (`/service-alerts`):** Qualitative reliability indicators (`Recent GPS information`, `Recent driver update`, `Schedule-based estimate`, `Stale information`, `Offline cached information`) and active disruption tracking.
- **Community Reporting & Multilingual EN/TA/SI (`/community`):** Privacy-preserving community observations plus English, Tamil, and Sinhala UI & Rule-Based Assistant support.
- **Operator Analytics (`/operator`):** Snapshot KPIs, route delay breakdown, and CSV export (`operator_roles`-protected in Cloud Mode).
- **Driver Smartphone GPS Sharing (Phase 09):** Permission-based foreground `navigator.geolocation` sharing in Cloud Mode (`003_gps_tracking.sql`, `DriverGPSPanel.jsx`) with 90s renewable lease, server-side rate limiting, Leaflet `LocationAccuracyCircle`, freshness indicators, and automatic fallback to driver-reported stops. See [docs/GPS_TRACKING_SETUP.md](docs/GPS_TRACKING_SETUP.md).
- **Supabase Cloud & Realtime Sync (Phase 08):** Supports `local` (LocalStorage) and `cloud` (Supabase PostgreSQL + Auth + RLS + Realtime `postgres_changes` + read-only offline cache `gobus-lk-cloud-cache-v1`). See [docs/SUPABASE_SETUP.md](docs/SUPABASE_SETUP.md).
- **GoBus AI Assistant:** Conversational assistant on `/find-bus` running in deterministic **Rule-Based Assistant Mode** (offline-capable, zero API keys required) with an optional `POST /api/assistant` client hook.

---

## Main Innovation: Dynamic Smart Journey Recommendation Engine

The deterministic recommendation engine (`src/utils/transitEngine.js`) computes:
- **Adjusted ETA:** `Scheduled arrival at boarding stop + reported delay` (delay is counted **only once**).
- **Remaining Wait Time:** `max(0, round((Adjusted ETA - current time) / 60000))`
- **Total Estimated Journey Time:** `Remaining wait time + segment travel duration`

When a driver reports a delay (e.g., `+20 min` on **Express Bus A**), the passenger dashboard recalculates all eligible non-`Full` buses, promotes **Local Bus B** as the new fastest option, and displays the exact time saved compared with the next alternative.

---

## Target Users

- **University students** (e.g., SEUSL Oluvil commuters)
- **Daily commuters** travelling between towns
- **General passengers** comparing bus fares and times
- **Bus drivers & conductors** sharing trip status updates

---

## Technology Stack

- **Frontend:** React 19, Vite 8, JavaScript
- **Styling & Icons:** Tailwind CSS v4, Lucide React
- **Routing & State:** React Router DOM v7, React Context API, LocalStorage (`storage` event cross-tab sync)
- **Mapping:** Leaflet, React Leaflet, OpenStreetMap tiles
- **Testing & Quality:** Vitest, ESLint

---

## System Architecture

```mermaid
flowchart TB
  P["Passenger Interface (/find-bus)"] --> App["React + Vite Application"]
  D["Driver Interface (/driver)"] --> App
  T["Tracking Dashboard (/track-bus)"] --> App

  App --> Ctx["Shared State (BusContext)"]
  Ctx <--> LS["LocalStorage (gobus-lk-buses-v1 + storage event)"]
  Ctx --> Data["Transportation Dataset (src/data/busData.js)"]

  App --> Engine["ETA & Recommendation Engine (transitEngine.js)"]
  Data --> Engine

  T --> Map["Leaflet + OpenStreetMap (BusMap.jsx)"]
  P --> Asst["GoBus AI Assistant (Rule-Based Fallback)"]
  Engine --> Asst
  Asst -. "Optional when configured" .-> API["POST /api/assistant"]
```

---

## Project Structure

```text
GoBus-LK/
├── .cursor/rules/          # Cursor project rules
├── docs/                   # Hackathon submission, architecture, demo & QA docs
├── public/images/          # Local SVG logo (gobus-logo.svg)
├── src/
│   ├── components/         # Navbar, Footer, Layout, SearchForm, BusCard, BusMap, JourneyAssistant, etc.
│   ├── context/            # BusContext.jsx (LocalStorage + cross-tab sync)
│   ├── data/               # busData.js (11 stops, 6 routes, 10 demo trips)
│   ├── hooks/              # useBus.js
│   ├── pages/              # Home, Passenger, Tracking, Driver, About, NotFound
│   ├── services/           # transitService.js, aiService.js
│   ├── tests/              # Vitest suites (foundation, dataValidation, transitEngine, assistant)
│   └── utils/              # transitEngine.js, assistant.js
├── .env.example            # Optional server-side AI environment template
├── vercel.json             # Vercel SPA routing configuration
└── package.json
```

---

## Installation Instructions

**Prerequisites:** Node.js `^20.19.0` or `>=22.12.0` (required by Vite 8; tested on Node.js `v26.9.0`) and npm.

```bash
# 1. Clone the repository
git clone https://github.com/haff123/GoBus-LK.git
cd GoBus-LK

# 2. Install dependencies
npm install

# 3. Start the development server
npm run dev
```

---

## Environment Configuration

Copy `.env.example` to `.env` only if configuring optional server-side AI features:

```env
OPENAI_API_KEY=
OPENAI_MODEL=gpt-6-luna
AI_ENABLED=false
```

- **No API key is required** to run GoBus LK; the **Rule-Based Assistant** works out of the box.
- Never use `VITE_OPENAI_API_KEY` or expose private keys in frontend code.

---

## Testing & Build Commands

```bash
npm run lint     # Run ESLint across all source files
npm test         # Run Vitest automated test suite (once and exit)
npm run build    # Build production bundle into dist/
npm run preview  # Preview the production build locally
```

---

## Live Demonstration (Kalmunai → Oluvil)

1. Open `/driver` and click **Reset Demo Data** (confirm reset).
2. Open `/find-bus?from=kalmunai&to=oluvil` in a second tab.
   - **Express Bus A** (`5 min` wait + `25 min` travel = `30 min` total, `LKR 80`, `Low` crowd) is **Recommended**.
   - **Local Bus B** (`15 min` wait + `20 min` travel = `35 min` total, `LKR 60`, `Medium` crowd) is the alternative.
3. In the `/driver` tab, select **Express Bus A**, click **20 min** delay, and click **Update Bus Status**.
4. Return to `/find-bus` (without refreshing): **Express Bus A** updates to `50 min` total, a **DelayAlert** appears, and **Local Bus B** becomes the **Recommended** bus (**Saves 15 min**).
5. Open `/track-bus?bus=bus-demo-a` to view **Express Bus A** in **Amber** on the Leaflet map and `RouteTimeline`.
6. Open **GoBus AI Assistant** on `/find-bus` and ask `"Are there any delayed buses?"` or `"Find the cheapest bus from Kalmunai to Oluvil"`.

---

## Screenshots

Automated browser screenshots were not captured in this environment. To add screenshots to `docs/screenshots/`, run `npm run dev` and capture:
1. Home page (`/`), 2. Passenger dashboard before delay (`/find-bus?from=kalmunai&to=oluvil`), 3. Driver dashboard (`/driver`), 4. Passenger dashboard after 20-min delay, 5. Bus tracking (`/track-bus`), 6. GoBus AI Assistant, and 7. Mobile view (`375px`).

---

## Deployment (Vercel)

- **Live Website URL:** `[Insert verified Vercel URL after importing GitHub repo on vercel.com]`
- **Build Settings:** Framework `Vite`, Install `npm install`, Build `npm run build`, Output `dist`.
- **SPA Routing:** Configured in `vercel.json` (`/((?!api/).*)` → `/index.html`).

---

## Current Limitations

- Transportation routes, stops, and schedules are **demonstration data** (not official SLTB/NTC timetables).
- Bus fares in LKR are **illustrative** segment estimates.
- Bus locations are **simulated driver-reported stops**; actual GPS tracking is not implemented.
- `localStorage` synchronization works **only within the same browser and website origin**; cross-device sync requires a centralized backend.
- Driver authentication is not implemented in this prototype.
- External AI is optional; the app defaults to the deterministic Rule-Based Assistant.

---

## Future Improvements

See [docs/V2_ROADMAP.md](docs/V2_ROADMAP.md) for the full GoBus LK 2.0 roadmap (Phases 06–15).

### Phase 06 Reliability & Architecture Upgrades
- Validated journey state transitions (`validators.js`) and safe `localStorage` error/quota warnings (`localTransitRepository.js`).
- Added 5-minute active boarding grace period, non-Full alternative comparisons, and `dataFreshness.js` heuristics.
- Improved assistant unsupported-location detection (never silently falling back to the selected route) and avoided unnecessary `/api/assistant` calls when external AI is disabled.
- Added `transitRepository.js` boundary and optional GPS fields for future Supabase & GPS phases.

- Verified official public transportation schedules
- Real-time GPS-based bus tracking
- Firebase or Supabase integration for cross-device synchronization
- Secure driver authentication and operator dashboards
- Multilingual accessibility (Tamil, Sinhala, English)
- Islandwide transportation network expansion

---

## Developer Information

- **Team / Developer:** `[Insert Team / Developer Name]`
- **Event:** MLH Campus Hack Days SEUSL 2026

## Acknowledgements

- **MLH Campus Hack Days SEUSL 2026** organizers and mentors
- Open-source ecosystem: React, Vite, Tailwind CSS, Lucide React, Leaflet, React Leaflet, Vitest
- Map tiles & geographic data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors
