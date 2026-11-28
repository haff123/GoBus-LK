# GoBus LK

**Less Waiting. Smarter Travelling.**

> **Hackathon:** MLH Campus Hack Days SEUSL 2026  
> **Sector:** Transportation & Mobility  
> **Status:** Phase 01 — Project Foundation (Demo Mode)

---

## Problem Statement

Passengers in Sri Lanka struggle to access reliable information about public transport routes, arrival times, and delays. Commuters often face long, unpredictable roadside waits without knowing when the next bus will arrive, how crowded it is, or whether a better alternative exists.

## Proposed Solution

**GoBus LK** is an intelligent public transportation web application designed for Sri Lanka. It helps passengers find buses, check estimated arrival times, compare journeys, identify delays, and receive smart transportation recommendations.

---

## Currently Implemented (Phase 01: Project Foundation)

- React + Vite + JavaScript project setup with Tailwind CSS v4
- React Router DOM navigation (`/`, `/find-bus`, `/track-bus`, `/driver`, `/about`, `*`)
- Shared `Layout` with responsive `Navbar` (SVG logo, Demo Mode badge, mobile hamburger menu), `ScrollToTop`, and `Footer`
- Design system with `#059669` Emerald primary, `#0F172A` Navy secondary, `#F8FAFC` background, and Inter typography
- Organized folder architecture (`components`, `pages`, `context`, `data`, `services`, `utils`, `hooks`, `tests`)
- Vitest foundation test suite and `.cursor/rules/project.mdc` project rules
- Meaningful placeholder pages for Home, Passenger Dashboard, Bus Tracking, Driver Dashboard, About, and 404 Not Found

## Planned Features (Upcoming Phases)

- Interactive bus route search & passenger dashboard
- Estimated arrival time (ETA) & LKR fare calculations
- Smart journey recommendation engine
- Interactive Leaflet bus tracking map
- Driver dashboard with live delay & crowd level updates via LocalStorage
- Optional AI journey assistant

---

## Technology Stack

- **Frontend:** React JS, Vite, JavaScript
- **Styling:** Tailwind CSS, Lucide React icons
- **Routing & State:** React Router DOM, React Context API, LocalStorage
- **Mapping (Planned):** Leaflet, React Leaflet
- **Testing & Linting:** Vitest, ESLint

---

## Installation Instructions

```bash
# 1. Install dependencies
npm install

# 2. Start development server
npm run dev

# 3. Run tests
npm test

# 4. Run linter and production build
npm run lint
npm run build
```

---

## Development Roadmap

1. **Phase 01:** Project Foundation, Routing, Design System & Architecture *(Completed)*
2. **Phase 02:** Passenger Dashboard, Route Search, ETA & Recommendation Engine
3. **Phase 03:** Interactive Bus Tracking Map & Driver Dashboard
4. **Phase 04:** Polish, Testing & Final Demo Preparation

---

## Prototype Limitations

- Runs in **Demo Mode** using simulated sample transportation data for the Eastern Province corridor (Kalmunai, Sainthamaruthu, Oluvil, Akkaraipattu, Sammanthurai, Batticaloa).
- Does not connect to official SLTB/NTC live GPS feeds.
- No user authentication or online payment processing.
