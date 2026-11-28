# Presentation Deck & Speech — GoBus LK

## 8-Slide Hackathon Presentation

### Slide 01 – Introduction
- **Title:** GoBus LK — *Less Waiting. Smarter Travelling.*
- **Event:** MLH Campus Hack Days SEUSL 2026 (Problem Statement 06: Improving Public Transportation)
- **Team:** `[Insert Team / Developer Name]`
- **Visual:** GoBus LK logo + clean dark-navy/emerald title card.
- **Speaker Notes:** Introduce GoBus LK and our mission to reduce unnecessary bus-stand waiting in Sri Lanka.

### Slide 02 – Problem Statement
- Unpredictable bus arrival times
- Limited visibility into routes and LKR fares
- Unannounced traffic delays
- Unnecessary roadside waiting for students and daily commuters
- **Visual:** 4-icon problem grid.
- **Speaker Notes:** Highlight how commuters along the Eastern Province corridor wait without knowing whether a bus is on time, delayed, or full.

### Slide 03 – Proposed Solution
- Intelligent, mobile-first public transportation assistant for Sri Lanka
- Direct route search & estimated arrival times
- Driver-reported status, stop, delay, and crowd updates
- Dynamic Smart Journey Recommendations
- **Visual:** Landing page & Passenger Dashboard overview.
- **Speaker Notes:** Explain how GoBus LK connects passenger planning with driver updates in one interface.

### Slide 04 – Key Features
- **Passenger Dashboard:** Search, sort, filter, LKR fare comparison, and crowd indicators
- **Driver Dashboard:** Journey lifecycle, stop progression, delay & crowd reporting
- **Smart Recommendation:** Highlights fastest non-full bus and exact minutes saved
- **Simulated Bus Tracking:** Leaflet + OpenStreetMap with `RouteTimeline` fallback
- **GoBus AI Assistant:** Natural-language Q&A in deterministic Rule-Based Mode
- **Visual:** 5-card feature summary.
- **Speaker Notes:** Emphasize that every core feature is working and backed by automated tests.

### Slide 05 – Main Innovation
- **Dynamic Smart Journey Recommendation Engine**
- **Before 20-min Delay (Kalmunai → Oluvil):**
  - Express Bus A: `5 min` wait + `25 min` travel = **30 min total** (`LKR 80`, `Low`) → **Recommended**
  - Local Bus B: `15 min` wait + `20 min` travel = **35 min total** (`LKR 60`, `Medium`)
- **After 20-min Delay on Express Bus A:**
  - Express Bus A: `25 min` wait + `25 min` travel = **50 min total**
  - Local Bus B: **35 min total** → **New Recommendation (Saves 15 minutes)**
- **Visual:** Side-by-side before/after comparison card.
- **Speaker Notes:** Explain that delays are counted once and recommendations update automatically without refreshing.

### Slide 06 – System Architecture
- React 19 + Vite + Tailwind CSS + React Router DOM
- Shared `BusContext` + `localStorage` cross-tab sync (`gobus-lk-buses-v1`)
- Pure `transitEngine.js` + `assistant.js` separated from UI
- Lazy-loaded Leaflet + OpenStreetMap tracking view
- **Visual:** Mermaid architecture diagram from `docs/ARCHITECTURE.md`.
- **Speaker Notes:** Highlight clean separation of business logic, 21 passing Vitest tests, and offline fallbacks.

### Slide 07 – Live Demonstration
1. Reset Demo Data in `/driver`
2. Search `Kalmunai → Oluvil` in `/find-bus` (Express Bus A recommended)
3. Report `20 min` delay on Express Bus A in `/driver`
4. Observe automatic switch to Local Bus B (`Saves 15 min`)
5. Inspect `/track-bus` map + timeline and ask GoBus AI Assistant
- **Visual:** Live browser demo (two tabs side by side).
- **Speaker Notes:** Keep narration crisp while executing the 2-minute live walkthrough.

### Slide 08 – Social Impact & Future Vision
- **Impact:** Less roadside waiting, clearer cost/crowd choices, better rider–driver visibility
- **Future Vision:** Verified SLTB/private schedules, real GPS hardware feeds, Firebase/Supabase cross-device sync, authenticated driver accounts, Tamil/Sinhala/English UI, islandwide expansion
- **Visual:** Roadmap timeline + GoBus LK tagline.
- **Speaker Notes:** Be transparent about current Demo Mode limitations and close with *"Less Waiting. Smarter Travelling."*

---

## 2–3 Minute Presentation Speech

> "Every day across Sri Lanka, university students and commuters stand at bus halts with the same frustrating question: *When will the next bus actually arrive, and is it delayed?*
>
> To solve this, we built **GoBus LK** — *Less Waiting. Smarter Travelling.*
>
> GoBus LK is a mobile-first public transportation assistant designed for the Eastern Province corridor, connecting 11 towns from Batticaloa to Akkaraipattu, including Kalmunai and Oluvil.
>
> On our Passenger Dashboard, commuters enter their starting stop and destination to immediately see estimated arrival times, travel durations, LKR fares, crowd levels, and delay alerts. At the heart of GoBus LK is our deterministic **Smart Journey Recommendation Engine**. It calculates total journey time—remaining wait time plus travel time—while ensuring reported delays are counted only once and avoiding Full buses whenever a non-full option is available.
>
> Let me show you how this works in practice. For a trip from Kalmunai to Oluvil, Express Bus A arrives in 5 minutes and takes 25 minutes—30 minutes total—so GoBus LK recommends Express Bus A. Now, if the driver opens the Driver Dashboard and reports a 20-minute delay, our shared state updates immediately across tabs. Express Bus A's total time rises to 50 minutes, a delay alert appears, and GoBus LK automatically recommends Local Bus B—saving the passenger 15 minutes.
>
> We also built a simulated bus tracking dashboard using Leaflet and OpenStreetMap with a resilient Route Timeline fallback, plus the GoBus AI Assistant running in deterministic Rule-Based Mode so passengers can ask natural-language questions without needing any external API keys.
>
> Because this is a three-hour hackathon prototype, all schedules and stops are demonstration data, driver updates sync within the same browser via LocalStorage, and bus positions represent driver-reported stops rather than live GPS. In the future, we aim to integrate verified operator schedules, real GPS feeds, a centralized cloud database, authenticated driver accounts, and Tamil, Sinhala, and English support across Sri Lanka.
>
> Thank you. **GoBus LK — Less Waiting. Smarter Travelling.**"

