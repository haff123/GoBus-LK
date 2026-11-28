# Final Test Report — GoBus LK

**Test Date:** 2026-11-28  
**Project:** GoBus LK (MLH Campus Hack Days SEUSL 2026)  
**Environment:** Windows, Node.js `v26.9.0`, Vite `8.4.0`, Vitest `5.1.2`

---

## Automated Test Results (`npm test`)

- **Status:** **PASSED** (4 test files, 21/21 tests passed, 0 failed, 0 skipped)
- **Suites Executed:**
  1. `src/tests/foundation.test.js` (3 tests) — Corridor stops, demo dataset structure, service matching.
  2. `src/tests/dataValidation.test.js` (3 tests) — Unique stop/route/bus IDs, valid coordinates, segment duration/fare array integrity, valid status/crowd enums.
  3. `src/tests/transitEngine.test.js` (9 tests) — Direction filtering, intermediate stops, completed/cancelled/passed/expired exclusions, ETA & segment fare accuracy, deterministic Kalmunai → Oluvil 20-minute delay scenario, tie-breaking, `NaN`/Full-capacity guards.
  4. `src/tests/assistant.test.js` (6 tests) — Route search, cheapest/crowd/arrival queries, driver delay reflection, clarification/unsupported handling, mocked `/api/assistant` fallback.

## Lint & Production Build Results

- **ESLint (`npm run lint`):** **PASSED** (0 errors, 0 warnings).
- **Production Build (`npm run build`):** **PASSED** (`dist/` built in ~775ms; `Tracking` chunk code-split to `173.82 kB`, main chunk `354.98 kB`).

## Main Demonstration Verification

- **Kalmunai → Oluvil Scenario:** Verified deterministically in `src/tests/transitEngine.test.js` using fixed timestamp `1780000000000`:
  - Initial: Express Bus A (`5 min` wait + `25 min` travel = `30 min`, `LKR 80`, `Low`) recommended over Local Bus B (`35 min`, `LKR 60`, `Medium`).
  - After 20-min delay on Express Bus A: Express Bus A = `50 min`; Local Bus B (`35 min`) becomes recommended with `15 min` saved.

## Tests Not Executed / Pending Manual Verification

- **Automated Browser / Visual E2E Testing:** Not executed in this environment (no headless browser tool run).
- **Live Vercel Production Verification:** Pending developer import/deployment on Vercel.
- **Manual Checks Recommended for Developer:**
  1. Verify desktop (`1440px`) and mobile (`375px`) rendering across `/`, `/find-bus`, `/track-bus`, `/driver`, and `/about`.
  2. Verify two-tab `localStorage` synchronization between `/driver` and `/find-bus` / `/track-bus` in the browser.
  3. Verify OpenStreetMap tile rendering and `BusMarker` popups on `/track-bus`.
  4. Verify direct URL refresh on nested routes after Vercel deployment.

## Known Issues

- None blocking build, lint, or automated tests. Prototype limitations (simulated data, no live GPS, same-browser `localStorage` sync, unauthenticated driver UI) are documented in `README.md`.

