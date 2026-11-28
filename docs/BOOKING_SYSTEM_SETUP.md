# GoBus LK — Smart Bus Booking & Digital Ticketing Setup

This guide documents **Phase 16 (GoBus Smart Booking)**, including the additive database migration, segment-based seat allocation model, atomic RPCs, Row Level Security (RLS), QR ticket verification, and demonstration caveats.

---

## 1. Database Migration (`005_smart_booking.sql`) & Demo Seed (`seed_booking_demo.sql`)

Run `supabase/migrations/005_smart_booking.sql` and `supabase/migrations/006_payments_and_checkout.sql` after migrations `001` through `004`, and then run `supabase/seed_booking_demo.sql` in your Supabase SQL Editor to populate the 10 sample bookable buses and 30/32/36/40-seat layouts safely without overwriting active bookings.

### Tables & Views Added
- `seat_layouts` & `bus_seats`: Reusable bus seat configurations (includes sample `layout-32-standard` with 32 seats in a `2x2` layout).
- `bus_trips` (altered additively): Adds `booking_enabled`, `seat_layout_id`, `is_operator_approved`, and `booking_cutoff_minutes`.
- `bookings`: Passenger reservations referencing `auth.users(id)`, `bus_trips(id)`, boarding/destination stops, stop indices, fare, `payment_method` (`Pay on Boarding`), `payment_status`, `booking_status`, `idempotency_key`, and `rebooked_from_booking_id`.
- `booking_seats`: Links a booking to one or more `bus_seats`.
- `seat_allocations` *(private)*: Enforces segment-level exclusivity via `PRIMARY KEY (trip_id, seat_id, segment_index)`. Only segments `[boarding_stop_index, destination_stop_index - 1]` are locked, allowing another passenger to book the same seat for a non-overlapping leg.
- `seat_availability_public` *(sanitized view + Realtime)*: Exposes `(trip_id, seat_id, segment_index)` without any passenger PII (`user_id`, names, or booking IDs). Added to `supabase_realtime` for live cross-device seat updates.
- `tickets`: Digital ticket metadata (`ticket_reference`, `ticket_status`, `issued_at`, `valid_until`, `boarded_at`).
- `ticket_credentials` *(private)*: Stores `token_hash` (SHA-256 hex digest of the raw QR credential). Neither passengers nor drivers can read raw `token_hash` rows directly via RLS.

---

## 2. Atomic RPCs (`SECURITY DEFINER`)

All state-changing reservation and boarding actions run inside PostgreSQL functions with explicit `auth.uid()` checks and `SET search_path = public`:

1. **`create_bus_booking(...)`**
   - Validates authenticated passenger (`auth.uid()`), trip `booking_enabled`, valid stop ordering, and up to 4 seats.
   - Enforces idempotency via `idempotency_key`.
   - Inserts into `seat_allocations` — concurrent conflicting requests hit the primary key and fail cleanly.
   - Computes fare server-side from `bus_routes.segment_fares`, creates `bookings`, `booking_seats`, `tickets`, and returns raw QR tokens **once** on creation (storing only SHA-256 hashes in `ticket_credentials`).
2. **`cancel_bus_booking(p_booking_id, p_reason)`**
   - Verifies booking ownership (`user_id = auth.uid()`), marks booking & tickets `Cancelled`, and deletes `seat_allocations` so seats become immediately available again.
3. **`rebook_bus_journey(...)`**
   - Atomically locks replacement trip segments, creates the new booking & tickets, marks the original booking `Rebooked` (with its tickets `Rebooked`), and releases the original seat allocations in one transaction. If any step fails, the original booking remains intact.
4. **`verify_bus_ticket(p_ticket_token, p_trip_id, p_confirm_boarding, p_collect_payment)`**
   - Verifies driver assignment (`driver_assignments`) for `p_trip_id`.
   - Hashes the scanned token with SHA-256 and returns `Valid Ticket`, `Already Boarded`, `Cancelled Ticket`, `Expired Ticket`, `Wrong Bus`, or `Invalid Ticket`.
   - Keeps inspection (`confirm_boarding=false, collect_payment=false`), `Pay on Boarding` collection (`collect_payment=true`), and boarding confirmation (`confirm_boarding=true`) distinct.

---

## 3. Cloud vs. Local Demo Mode

- **Cloud Mode (Supabase configured):** Requires authenticated passenger accounts (`/login`, `/register`) for booking and authenticated driver accounts (`/driver` -> `/driver/scan-ticket`) for QR verification. Seat availability updates live via Supabase Realtime (`seat_availability_public`).
- **Local Demo Mode (no Supabase env vars):** Uses `localStorage` (`gobus-lk-demo-bookings-v1`) and `sessionStorage` so judges and evaluators can test seat selection, QR ticket generation, driver scanning, and Smart Rebooking immediately on a single device.
- **Safety & Scope Notices:**
  - All demonstration bookings/tickets display **`DEMO TICKET – NOT VALID FOR ACTUAL TRANSPORTATION`**.
  - **No online payment processing or card storage** is included in Phase 16; all reservations use **`Pay on Boarding`** unless an authorized operator enables approved ticketing.

