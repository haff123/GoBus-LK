# GoBus LK

**Less Waiting. Smarter Travelling.**

> **Hackathon:** MLH Campus Hack Days SEUSL 2026  
> **Sector:** Transportation & Mobility  
> **Status:** Phase 02 — Core Application Development (Demo Mode)

---

## Problem Statement

Passengers in Sri Lanka struggle to access reliable information about public transport routes, arrival times, and delays. Commuters often face long, unpredictable roadside waits without knowing when the next bus will arrive, how crowded it is, or whether a better alternative exists.

## Proposed Solution

**GoBus LK** is an intelligent public transportation web application designed for Sri Lanka. It enables passengers to search direct routes, view estimated arrival times and LKR fares, identify reported delays, and receive deterministic smart journey recommendations—while allowing drivers to publish live status, stop, delay, and crowd updates.

---

## Phase 02 Implemented Features

- **Transportation Dataset (`src/data/busData.js`):** 11 Eastern Province corridor stops (Batticaloa to Akkaraipattu), 6 illustrative routes, and 10+ relative-timestamp sample bus trips including the deterministic **Kalmunai → Oluvil** demonstration scenario.
- **Shared State & Cross-Tab Sync (`src/context/BusContext.jsx`):** Single source of truth persisted under `gobus-lk-buses-v1` in `localStorage`, with automatic `storage` event synchronization across tabs of the same browser and origin.
- **Landing Page (`src/pages/Home.jsx` & `src/components/SearchForm.jsx`):** Hero section with local SVG illustration, reusable journey search form navigating to `/find-bus?from=...&to=...`, Features, How It Works, and Benefits sections.
- **Passenger Dashboard (`src/pages/Passenger.jsx`):** Reads URL search parameters, refreshes ETAs every 30 seconds, provides sorting (`Recommended`, `Earliest`, `Fastest`, `Lowest Fare`, `Least Crowded`) and filtering (`All`, `Express`, `Local`, `On-Time`), expandable route stop details, `DelayAlert`, and `RecommendationCard`.
- **ETA & Smart Recommendation Engine (`src/utils/transitEngine.js`):** Deterministic JavaScript engine calculating adjusted ETA, waiting time, segment travel duration, total journey time, LKR fares, time saved vs. the next alternative, and capacity warnings when all matching buses are `Full`.
- **Driver Dashboard (`src/pages/Driver.jsx`):** Bus selector, journey lifecycle controls (`Start`, `End`, `Cancel`), forward-only active stop progression with visual timeline, delay reporting (`0–180` min + reason), crowd level selector (`Low`, `Medium`, `Full`), and `Reset Demo Data` with confirmation.

---

## Application Architecture

```text
src/
├── components/     # Navbar, Footer, Layout, SearchForm, BusCard, RecommendationCard, DelayAlert
├── context/        # BusContext.jsx (LocalStorage + cross-tab sync)
├── data/           # busData.js (BUS_STOPS, ROUTES, createInitialBuses)
├── hooks/          # useBus.js
├── pages/          # Home, Passenger, Tracking (Phase 03 placeholder), Driver, About, NotFound
├── services/       # transitService.js
├── tests/          # Vitest automated test suites
└── utils/          # transitEngine.js (route matching, ETA, recommendation engine)
```

---

## ETA & Smart Recommendation Logic

- **Adjusted ETA:** `Scheduled arrival at boarding stop + reported delay (counted once)`
- **Remaining Wait Time:** `max(0, round((Adjusted ETA - current time) / 60000))`
- **Travel Duration:** Sum of segment durations between selected boarding and destination stops
- **Total Journey Time:** `Remaining wait time + travel duration`
- **Recommendation Ranking:** Prefers non-`Full` buses, then sorts deterministically by `totalJourneyMinutes` → `estimatedFareLKR` → `crowdRank (Low=1, Medium=2, Full=3)` → `bus.id`.

---

## Two-Tab Driver Delay Demonstration (Kalmunai → Oluvil)

1. Open **Tab 1** at `/find-bus?from=kalmunai&to=oluvil`.
   - **Express Bus A** (`5 min` wait + `25 min` travel = `30 min` total, `LKR 80`, `Low`) is **Recommended**.
   - **Local Bus B** (`15 min` wait + `20 min` travel = `35 min` total, `LKR 60`, `Medium`) is the alternative.
2. Open **Tab 2** at `/driver`.
3. Select **Express Bus A**, choose **20 min** delay, and click **Update Bus Status**.
4. Switch back to **Tab 1**: **Express Bus A** updates to `50 min` total, a **DelayAlert** appears, and **Local Bus B** automatically becomes the **Recommended** bus (`Saves 15 min`).
5. Click **Reset Demo Data** in `/driver` to restore the initial scenario.

---

## Automated Testing & Build Commands

```bash
npm install
npm run dev      # Start local dev server
npm test         # Run Vitest unit & engine tests
npm run lint     # Run ESLint
npm run build    # Production build
```

---

## Current Limitations

- **Simulated Data:** All bus stops, routes, schedules, fares, and statuses are demonstration data, not official SLTB/NTC timetables.
- **Same-Browser Sync Only:** `localStorage` synchronization works only across tabs within the same browser and website origin, not across separate devices.
- **No Live GPS:** Actual GPS tracking and interactive Leaflet maps are scheduled for Phase 03.
- **No External AI / Auth / Payments:** Recommendations use deterministic JavaScript calculations; production deployment would require verified transit feeds, authenticated driver accounts, and a centralized backend database.
