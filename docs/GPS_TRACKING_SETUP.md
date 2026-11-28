# GPS Tracking Setup & Architecture — GoBus LK 2.0

## Overview
Phase 09 adds **permission-based foreground smartphone GPS sharing** for authenticated drivers on active assigned trips, synchronized via Supabase Realtime to passenger maps and Journey Guardian.

## Database Migration (`003_gps_tracking.sql`)
Run `supabase/migrations/003_gps_tracking.sql` in **Supabase SQL Editor** after `001_initial_schema.sql` and `002_security_and_realtime.sql`:
- **`public.bus_locations`:** Stores only the latest public location per `trip_id`, with an independent `revision`, `sharing_active`, `expires_at`, and `location_source` (`browser_geolocation` | `none`).
- **`public.bus_location_sessions`:** Private tracking sessions (RLS enabled, no public `SELECT`) enforcing one active 90-second renewable lease per trip.
- **RPC Functions:**
  - `start_trip_location_sharing(p_trip_id)`
  - `publish_trip_location(p_trip_id, p_session_id, p_latitude, p_longitude, p_accuracy_meters, p_speed_mps, p_heading_degrees, p_captured_at)` (enforces 4-second server rate limit, freshness, and active lease)
  - `stop_trip_location_sharing(p_trip_id, p_session_id)` (clears public coordinates immediately)
- **Automatic Cleanup:** `trg_cleanup_location_on_trip_end` invalidates sessions and clears public coordinates when a trip becomes `Completed` or `Cancelled`.
- **Realtime:** Adds `public.bus_locations` to `supabase_realtime`.

## Accuracy, Freshness & Fallback
- **Accuracy:** Good (`<= 30m`), Moderate (`31–100m`), Poor (`> 100m`, usable up to `500m`).
- **Freshness:** Fresh (`0–30s`), Aging (`31–60s`), Stale (`> 60s`), Expired (`expires_at <= now`), Unavailable.
- **Fallback Priority:** Fresh Browser GPS → Driver-Reported Stop → Approximate Simulated Stop → Unavailable.

## Privacy & Browser Limitations
- Requires **HTTPS** (or `localhost`) and explicit driver consent before calling `navigator.geolocation.watchPosition`.
- **Foreground Only:** Smartphone browsers may suspend timers, geolocation, and WebSockets when the screen is locked or the app is backgrounded. Production fleets require a dedicated native driver app.
- **No Passenger Tracking:** Passenger locations are never collected. Exact GPS coordinates are not persisted in `localStorage`.

