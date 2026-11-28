# System Architecture — GoBus LK

## High-Level Architecture

GoBus LK is a client-side React + Vite single-page application (SPA) built around a shared `BusContext` state store, `localStorage` persistence, and deterministic JavaScript calculation utilities.

```mermaid
flowchart LR
  subgraph UI["Frontend Pages & Components"]
    Home["Home (/)"]
    Pass["Passenger (/find-bus)"]
    Track["Tracking (/track-bus)"]
    Driver["Driver (/driver)"]
    Asst["JourneyAssistant"]
  end

  subgraph State["Shared State & Persistence"]
    Ctx["BusContext.jsx"]
    LS["localStorage (gobus-lk-buses-v1)"]
  end

  subgraph Logic["Pure Business Logic"]
    Data["busData.js (11 Stops, 6 Routes)"]
    Engine["transitEngine.js (Match, ETA, Recommend)"]
    Rules["assistant.js (Rule-Based Intent Engine)"]
  end

  Driver -->|Update stop, delay, crowd, status| Ctx
  Ctx <-->|Sync & storage event| LS
  Ctx --> Pass
  Ctx --> Track
  Ctx --> Asst
  Data --> Engine
  Engine --> Pass
  Engine --> Rules
  Rules --> Asst
```

## Frontend Components

- **Layout & Navigation:** `Layout.jsx`, `Navbar.jsx`, `Footer.jsx`, `ScrollToTop.jsx`
- **Search & Passenger UI:** `SearchForm.jsx`, `RecommendationCard.jsx`, `DelayAlert.jsx`, `BusCard.jsx`
- **Tracking & Map UI:** `BusMap.jsx` (with `ErrorBoundary`), `BusMarker.jsx`, `MapLegend.jsx`, `RouteTimeline.jsx`
- **Assistant UI:** `JourneyAssistant.jsx`

## Shared Data Management, Repository Boundaries & Models

- **`src/services/transitRepository.js` & `localTransitRepository.js`:** Repository abstraction wrapping `localStorage` (`gobus-lk-buses-v1`), schema validation (`src/utils/validators.js`), error/quota reporting, and `storage` event subscriptions—ready for a future Supabase adapter in Phase 08.
- **`src/utils/dataFreshness.js`:** Prototype freshness heuristic (`Recent update`, `Stale update`, `Schedule only`, `Unknown`) supporting future ETA Reliability features.
- **`BUS_STOPS`:** 11 Eastern Province stops with `id`, `name`, and approximate town-centre `coordinates` (`lat`, `lng`, `isApproximate: true`).
- **`ROUTES`:** 6 directed routes with `stopIds`, `segmentDurations` (minutes), and `segmentFares` (LKR).
- **`Bus` records:** `id`, `registrationNumber`, `name`, `type` (`Express`/`Local`), `routeId`, `currentStopIndex`, `scheduledStartTime`, `stopOffsets`, `fareMultiplier`, `delayMinutes`, `delayReason`, `crowdLevel` (`Low`/`Medium`/`Full`), `status` (`Scheduled`/`Active`/`Completed`/`Cancelled`), `lastUpdated`, plus optional future GPS fields (`latitude`, `longitude`, `accuracyMeters`, `locationUpdatedAt`, `locationSource`).
- **Cross-Tab Sync:** `BusContext.jsx` validates all mutations via `validateBusUpdate`, returns `{ ok, error, storageWarning }`, and prevents older `storage` snapshots from overwriting newer state.

## Journey Guardian Engine & Replanning (`src/utils/journeyGuardian.js`)

- **Consumes `transitEngine.js`:** `evaluateJourneyGuardian()` calls `findMatchingBuses()` directly so ETA, delay, and fare calculations are never duplicated.
- **Smart Leave Now:** `recommendedDepartureMs = estimatedBoardingMs - walkToStopMinutes - safetyBufferMinutes`, classifying `Leave Later`, `Leave Now`, `Boarding Risk`, and `Bus Unreachable`.
- **Arrive Before & Student Mode:** Uses `Asia/Colombo` (`+05:30`) date/time parsing (`parseColomboDeadlineMs`), adds `walkFromDestMinutes` to compute `estimatedFinalArrivalMs`, and subtracts `earlyArrivalMarginMinutes` in Student Mode.
- **Smart Budget & Monitoring:** Filters out unaffordable/unreachable/late buses, prioritizes non-`Full` options, detects disruptions on `monitoredBusId`, and presents a `Use This Alternative` confirmation flow.
- **Preferences Persistence:** Stored separately under `gobus-lk-guardian-v1` (`src/services/journeyGuardianStorage.js`, `src/hooks/useJourneyGuardian.js`), while `BusContext` continues syncing bus state across tabs for future Phase 08 Supabase integration.

## Route Matching, ETA & Recommendation Logic (`src/utils/transitEngine.js`)

1. **Route Matching:** Excludes `Completed`/`Cancelled` buses, reverse-direction routes (`fromIndex >= toIndex`), active buses that passed `fromIndex`, and expired boarding times (unless `Active` at `fromIndex`).
2. **ETA Calculation:**
   - `Adjusted ETA = scheduledStartTime + boardOffset + delayMinutes` (delay counted once)
   - `Remaining Wait = max(0, round((Adjusted ETA - nowMs) / 60000))`
   - `Total Journey = Remaining Wait + (destOffset - boardOffset)`
3. **Recommendation:** Filters to non-`Full` buses if available, sorts by `totalJourneyMinutes` → `estimatedFareLKR` → `crowdRank` → `id`, and computes `timeSavedMinutes` against the next alternative.

## Tracking & Assistant Architecture

- **Tracking:** `Tracking.jsx` is lazy-loaded in `App.jsx` so Leaflet is code-split. `BusMap.jsx` renders OpenStreetMap tiles, custom `divIcon` markers, and straight-line stop polylines, with `RouteTimeline.jsx` and `ErrorBoundary` as offline/error fallbacks.
- **Journey Assistant:** `aiService.js` attempts `POST /api/assistant` (with a 3.5s timeout) and falls back to `runRuleBasedAssistant()` in `assistant.js`, which uses `findMatchingBuses` and `analyzeJourneys` so all numbers come from deterministic app logic.

## Deployment, Security & Limitations

- **Deployment:** Configured for Vercel SPA hosting via `vercel.json` (`/((?!api/).*)` → `/index.html`).
- **Security:** Zero frontend API keys; `.env` files are gitignored; untrusted assistant text is rendered as plain React text (never raw HTML).
- **Limitations:** Simulated schedules/stops, no live GPS, no cross-device backend, and unauthenticated driver controls.

