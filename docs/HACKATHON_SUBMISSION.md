# Hackathon Submission Content — GoBus LK

## Project Name
GoBus LK

## Tagline
Less Waiting. Smarter Travelling.

## Short Description
An intelligent public transportation assistant that helps Sri Lankan bus passengers find routes, compare arrival times and LKR fares, track driver-reported stops, and receive dynamic journey recommendations.

## Full Description
Public bus passengers in Sri Lanka often face unpredictable arrival times, unannounced delays, and uncertainty about fares and crowding. **GoBus LK** addresses this challenge with a fast, mobile-first web application tailored to the Eastern Province corridor (from Batticaloa to Akkaraipattu, including Kalmunai, Sainthamaruthu, Oluvil, and Sammanthurai).

Passengers can search direct routes, compare waiting times, travel durations, LKR fares, and crowd levels, and view a **Smart Journey Recommendation** that automatically highlights the fastest non-full bus and calculates exact minutes saved. Meanwhile, drivers can update their current stop, journey status, crowd level, and reported delays from a mobile-friendly **Driver Dashboard**. Using `localStorage` cross-tab synchronization, a 20-minute delay reported by a driver immediately triggers delay alerts and recalculates the recommended bus on the passenger dashboard. GoBus LK also includes a simulated **Leaflet + OpenStreetMap** tracking dashboard with a route timeline fallback and a deterministic **GoBus AI Assistant**.

## Inspiration
Commuters and university students (such as those travelling to and from SEUSL Oluvil) frequently wait at roadside bus stands without knowing when the next bus will arrive or whether a delayed bus means another service is now faster. We wanted to build a practical, accessible tool that reduces wasted waiting time.

## What It Does
- **Journey Search & Comparison:** Matches direct routes, calculates segment fares in LKR, and estimates arrival and total journey times.
- **Dynamic Smart Recommendations:** Ranks buses deterministically and switches recommendations automatically when delays or crowd levels change.
- **Driver Status Updates:** Lets drivers start/end/cancel trips, advance stops, report delays, and update crowd levels.
- **Simulated Bus Tracking:** Plots driver-reported bus positions and route progress on an interactive Leaflet map with a timeline fallback.
- **GoBus AI Assistant:** Answers natural-language passenger questions using deterministic rule-based calculations.

## How We Built It
Built with **React 19, Vite 8, Tailwind CSS v4, React Router DOM, Lucide React, Leaflet / React Leaflet, Context API, LocalStorage, and Vitest**, following a phased architecture with AI-assisted development and automated unit testing.

## Challenges We Faced
- Designing a deterministic demo scenario (Kalmunai → Oluvil) using relative timestamps so arrival times stay valid during live judging regardless of when the demo is opened.
- Ensuring map and assistant features degrade gracefully offline or without external API keys.

## Accomplishments
- Delivered a complete, responsive 4-phase prototype with 21 passing Vitest unit tests, 0 ESLint errors, and a code-split production build.
- Demonstrated real-time same-browser synchronization where a 20-minute driver delay flips the passenger recommendation from Express Bus A to Local Bus B.

## What We Learned *(Developer Confirmation Recommended)*
- Separating pure transit calculations (`transitEngine.js`) from React UI components makes both automated testing and AI assistant grounding reliable.
- Providing deterministic fallbacks (Rule-Based Assistant and `RouteTimeline`) keeps the app dependable during live hackathon demos.

## What's Next
- Integrate verified SLTB and private operator timetables
- Add real GPS hardware/mobile feeds and a centralized database (Firebase/Supabase) for cross-device sync
- Add driver authentication and full Tamil/Sinhala/English UI support

## Technology Stack
React JS, Vite, Tailwind CSS, React Router DOM, Lucide React, Leaflet, React Leaflet, OpenStreetMap, Context API, LocalStorage, Vitest, ESLint.

## Links
- **GitHub Repository:** https://github.com/haff123/GoBus-LK.git
- **Live Website:** `[Insert verified Vercel URL]`
- **Demo Video:** `[Insert URL if required]`

## Team Details
- **Team Name:** `[Insert Team Name]`
- **Team Members:** `[Insert Member Name(s) and Role(s)]`
- **Hackathon:** MLH Campus Hack Days SEUSL 2026

