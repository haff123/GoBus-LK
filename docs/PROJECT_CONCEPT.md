# Project Concept — GoBus LK

**Tagline:** Less Waiting. Smarter Travelling.  
**Hackathon:** MLH Campus Hack Days SEUSL 2026  
**Problem Statement:** 06 – Improving Public Transportation  

---

## Problem Analysis

Public bus passengers in Sri Lanka frequently face uncertainty at bus stands:
- Unpredictable arrival times and unannounced delays.
- Difficulty comparing travel durations, LKR fares, and crowd levels across competing bus services.
- Lack of a simple communication channel between bus crews and waiting passengers.

## Proposed Solution

**GoBus LK** is a mobile-first web application that unifies passenger journey planning, driver status reporting, simulated corridor tracking, and a deterministic journey assistant into a single lightweight platform.

## Project Objectives

1. Reduce roadside waiting uncertainty with clear arrival and total-journey estimates.
2. Empower commuters to compare time, cost (LKR), and crowd comfort before boarding.
3. Enable drivers to broadcast stop progress, delays, and crowd levels with minimal effort.
4. Provide a transparent, resilient prototype that runs reliably in Demo Mode without paid APIs.

## Target Users

- **University students** commuting along the Eastern Province corridor (e.g., SEUSL Oluvil).
- **Daily commuters** travelling between Akkaraipattu, Kalmunai, Sammanthurai, and Batticaloa.
- **General passengers** looking for clear fare and route comparisons.
- **Bus drivers and conductors** updating trip status while safely stationary.

## Main Features

- **Journey Search & Passenger Dashboard** (`/find-bus`) with sorting, filtering, and route stop details.
- **Dynamic Smart Journey Recommendation Engine** (`transitEngine.js`) with delay alerts and time-saved comparisons.
- **Driver & Conductor Dashboard** (`/driver`) with lifecycle controls, stop progression, delay reporting, and crowd indicators.
- **Simulated Bus Tracking** (`/track-bus`) with Leaflet + OpenStreetMap and a `RouteTimeline` fallback.
- **GoBus AI Assistant** (`JourneyAssistant.jsx`) operating in deterministic Rule-Based Mode.

## Unique Innovation

Unlike static timetables, GoBus LK's **Dynamic Smart Journey Recommendation Engine** combines remaining waiting time and segment travel duration, counts reported delays exactly once, avoids recommending `Full` buses when a non-`Full` option exists, and recalculates the best alternative immediately when a driver reports a delay.

## Potential Social Impact & Scalability

- **Social Impact:** Helps commuters save waiting time, choose less crowded buses, and plan daily travel with greater confidence.
- **Scalability:** The modular data model (`BUS_STOPS`, `ROUTES`, `createInitialBuses`) and separated `transitEngine.js` allow new provinces, routes, and centralized backend feeds (e.g., Firebase/Supabase + real GPS) to be integrated without rewriting UI components.

## Future Development

- Official SLTB and private operator schedule integration
- Verified real-time GPS tracking and road-following routing
- Centralized cloud database for cross-device synchronization
- Authenticated driver accounts and multilingual (Tamil, Sinhala, English) UI

