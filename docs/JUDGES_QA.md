# Judges' Questions & Answers — GoBus LK

1. **What problem does GoBus LK solve?**  
   Passengers in Sri Lanka struggle with unpredictable bus arrivals, unannounced delays, and unclear fare/crowd options. GoBus LK helps commuters search routes, compare ETAs and LKR fares, and see driver-reported delays before leaving for the bus halt.

2. **What makes your project innovative?**  
   Our **Dynamic Smart Journey Recommendation Engine** recalculates the best non-full bus in real time whenever a driver reports a delay, showing exact minutes saved compared with the next alternative.

3. **How does the recommendation algorithm work?**  
   It filters out `Completed`, `Cancelled`, reverse-direction, passed, and expired buses, prefers non-`Full` buses when available, and sorts deterministically by `totalJourneyMinutes`, then `estimatedFareLKR`, then `crowdRank` (`Low=1`, `Medium=2`, `Full=3`), and finally `bus.id`.

4. **How do you calculate bus arrival times?**  
   `Adjusted ETA = scheduledStartTime + boardingStopOffset + delayMinutes` (with delay counted once). Remaining wait time is `max(0, round((Adjusted ETA - now) / 60000))`, and total journey time is `remainingWaitMinutes + segmentTravelDuration`.

5. **What happens when a bus is delayed?**  
   When a driver reports a delay (e.g., 20 minutes on Express Bus A), `BusContext` updates `localStorage` and notifies other open tabs via the `storage` event. The passenger dashboard displays a `DelayAlert` and promotes the faster alternative (Local Bus B, saving 15 minutes).

6. **Are the bus locations real GPS locations?**  
   No. In this Demo Mode prototype, bus locations are **simulated using driver-reported stops** plotted at approximate town-centre coordinates. We clearly label this on the Tracking Dashboard.

7. **Where does the transportation data come from?**  
   The 11 stops, 6 routes, and 10 trips are an illustrative demonstration dataset (`src/data/busData.js`) representing the Eastern Province corridor, using relative timestamps initialized at demo reset.

8. **What database do you use?**  
   This prototype uses client-side React Context (`BusContext`) backed by browser `localStorage` (`gobus-lk-buses-v1`) rather than a centralized backend database.

9. **Can two separate devices receive the same updates?**  
   Not in the current prototype. `localStorage` synchronization works only across tabs within the same browser and website origin. Cross-device sync would use Firebase or Supabase in production.

10. **Are you using an external AI model?**  
    By default, the **GoBus AI Assistant** runs in deterministic **Rule-Based Assistant Mode** (`src/utils/assistant.js`) with zero external API calls. An optional `POST /api/assistant` client hook (`src/services/aiService.js`) is included for future server-side integration.

11. **What is the difference between the AI assistant and recommendation engine?**  
    The recommendation engine (`transitEngine.js`) performs all numerical ETA, fare, and ranking calculations. The assistant parses natural-language passenger questions and communicates the engine's computed results.

12. **How do you prevent AI-generated incorrect transport information?**  
    All numerical values (ETAs, fares, registrations, delays) come exclusively from `transitEngine.js` and `busData.js`—never from free-form AI generation.

13. **How do you protect API keys?**  
    No API keys exist in frontend code or `VITE_` environment variables. `.env` files are gitignored, and `.env.example` keeps `AI_ENABLED=false` with empty placeholders.

14. **What happens if the map or AI service fails?**  
    `BusMap.jsx` has a React `ErrorBoundary` and tile-error handling that keep the `RouteTimeline` and bus list usable. `aiService.js` automatically falls back to the deterministic Rule-Based Assistant if `/api/assistant` is unavailable.

15. **Can this project scale across Sri Lanka?**  
    Yes. Stops, routes, and segment metrics are data-driven in `busData.js`, so adding new provinces or connecting to a centralized API requires no changes to the recommendation or UI components.

16. **How can transport operators benefit?**  
    Operators gain a simple mobile interface to share delays and crowd levels, improving passenger satisfaction and balancing demand across Express and Local services.

17. **What is the potential business model?**  
    A freemium commuter app supported by municipal/SLTB transit partnerships, anonymized corridor demand analytics, and optional operator fleet tools.

18. **How would you improve this project with more development time?**  
    Add a centralized database (Supabase/Firebase), authenticated driver accounts, real GPS telemetry, verified NTC/SLTB timetables, and full Tamil/Sinhala/English localization.

19. **How did AI coding tools help with development?**  
    AI-assisted development accelerated scaffolding the 5-phase React architecture, Leaflet integration, deterministic recommendation engine, and Vitest test suite within the 3-hour hackathon window.

20. **What are the limitations of this prototype?**  
    Simulated demonstration data, no live GPS tracking, same-browser `localStorage` sync only, unauthenticated Driver Dashboard, and Rule-Based Assistant active by default.

