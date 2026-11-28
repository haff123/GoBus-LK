# GoBus LK

**Less Waiting. Smarter Travelling.**

> **Hackathon:** MLH Campus Hack Days SEUSL 2026  
> **Sector:** Transportation & Mobility  
> **Status:** Phase 03 — Interactive Bus Tracking & AI Journey Assistant (Demo Mode)

---

## Problem Statement

Passengers in Sri Lanka struggle to access reliable information about public transport routes, arrival times, and delays. Commuters often face long, unpredictable roadside waits without knowing when the next bus will arrive, how crowded it is, or whether a better alternative exists.

## Proposed Solution

**GoBus LK** is an intelligent public transportation web application designed for Sri Lanka. It enables passengers to search direct routes, view estimated arrival times and LKR fares, track simulated bus positions on an interactive map, receive deterministic smart journey recommendations, and ask natural-language questions via the **GoBus AI Assistant**.

---

## Implemented Features

### Phase 01 & 02
- React + Vite + Tailwind CSS v4 + React Router DOM (`/`, `/find-bus`, `/track-bus`, `/driver`, `/about`, `*`)
- Eastern Province corridor dataset (11 stops, 6 routes, 10 relative-timestamp demo trips)
- Shared `BusContext` with `gobus-lk-buses-v1` LocalStorage persistence & cross-tab `storage` synchronization
- Passenger Dashboard with URL search params, 30-second ETA refresh, sorting, filtering, `RecommendationCard`, and `DelayAlert`
- Driver Dashboard with lifecycle controls (`Start`, `End`, `Cancel`), forward-only stop progression, delay reporting, crowd levels, and `Reset Demo Data`

### Phase 03
- **Interactive Bus Tracking (`/track-bus`):**
  - Built with **Leaflet**, **React Leaflet**, and **OpenStreetMap** tiles (`https://tile.openstreetmap.org/{z}/{x}/{y}.png`) with visible OpenStreetMap copyright attribution.
  - Custom `divIcon` markers distinguishing On-Time (Green), Delayed (Amber), Selected (Blue), and Bus Stops (Navy).
  - Illustrative stop-to-stop route polylines (completed vs. remaining segments) and clear `MapLegend`.
  - Dynamic synchronization with `BusContext` when drivers update stops, delays, crowd levels, or statuses.
  - `RouteTimeline` fallback and React `ErrorBoundary` so the page remains usable if map tiles or connectivity fail.
- **GoBus AI Assistant (`src/components/JourneyAssistant.jsx`):**
  - Conversational assistant accessible from the Passenger Dashboard supporting route search, fastest bus, cheapest bus, least crowded bus, delay checks, and arrival time queries.
  - **Rule-Based Assistant Mode (Active Default):** Deterministic keyword & stop-name matching (`src/utils/assistant.js`) backed directly by `transitEngine.js`—works offline with zero API keys.
  - **Optional External AI Mode (`src/services/aiService.js`):** Configured to call `POST /api/assistant` when deployed with a server-side `OPENAI_API_KEY`; automatically falls back to Rule-Based Assistant Mode during local Vite development or if the endpoint is unavailable.

---

## Geographic Coordinate Sources & Limitations

- Stop coordinates in `src/data/busData.js` represent **approximate town-centre locations** referenced from OpenStreetMap/gazetteer coordinates for Batticaloa, Kattankudy, Kaluwanchikudy, Kalmunai, Sainthamaruthu, Karaitivu, Sammanthurai, Nintavur, Oluvil, Addalaichenai, and Akkaraipattu.
- Route polylines are illustrative straight-line connections between stops, **not** verified road-following routes.
- Bus positions reflect **driver-reported stops** in Demo Mode, **not** live GPS tracking.

---

## Environment Variables & Local API Testing

Copy `.env.example` to `.env` if configuring optional server-side AI features:

```env
OPENAI_API_KEY=
OPENAI_MODEL=gpt-6-luna
AI_ENABLED=false
```

- **Security:** Never use `VITE_OPENAI_API_KEY` or expose API keys in frontend JavaScript.
- **Standard Vite Development (`npm run dev`):** Runs the frontend and automatically uses **Rule-Based Assistant Mode**.
- **Optional Serverless Testing:** Requires a server-side runtime (such as `vercel dev`) serving `POST /api/assistant` with server-side `OPENAI_API_KEY`.

---

## Automated Testing & Build Commands

```bash
npm install
npm run dev      # Start local dev server
npm test         # Run Vitest unit, data, engine, and assistant tests
npm run lint     # Run ESLint
npm run build    # Production build (dist/)
npm run preview  # Preview production build locally
```

---

## Known Limitations & Security Notes

- **Simulated Data:** All bus stops, routes, schedules, fares, and ETAs are illustrative demonstration data, not official SLTB/NTC timetables.
- **Driver-Reported Stops (No Live GPS):** Bus positions on `/track-bus` represent driver-reported stops in Demo Mode.
- **Same-Browser Sync Only:** `localStorage` (`gobus-lk-buses-v1`) synchronizes across tabs in the same browser and origin, not across separate devices.
- **Unauthenticated Driver Prototype:** The Driver Dashboard has no authentication in this hackathon prototype.
- **Optional External AI:** Rule-Based Assistant Mode is active by default with zero API keys required. Production deployment requires verified transit data, authenticated driver accounts, and centralized backend infrastructure.

---

## Demonstration Instructions (Two-Tab Delay & Tracking Demo)

1. Open `/find-bus?from=kalmunai&to=oluvil` in **Tab 1** (`Express Bus A` is recommended at `30 min` total).
2. Open `/driver` in **Tab 2**, select `Express Bus A`, set a **20 min** delay, and advance its stop to `Sainthamaruthu`, then click **Update Bus Status**.
3. Check **Tab 1** (`/find-bus`): `Local Bus B` becomes the **Recommended** bus (**Saves 15 min**).
4. Open `/track-bus?bus=bus-demo-a`: `Express Bus A` appears in **Amber** at `Sainthamaruthu` with updated `RouteTimeline` progress.
5. Open **GoBus AI Assistant** on `/find-bus` and ask `"Are there any delayed buses?"` or `"What is the cheapest bus from Kalmunai to Oluvil?"`.
6. Click **Reset Demo Data** in `/driver` to restore the initial state.
