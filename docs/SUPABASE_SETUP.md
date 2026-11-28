# Supabase Setup & Cloud Verification Guide — GoBus LK 2.0

## 1. Create a Supabase Project
1. Sign in at `https://supabase.com/` and click **New Project**.
2. Choose an organization, enter project name `gobus-lk`, set a strong database password, and select a nearby region (e.g., Singapore / Mumbai).

## 2. Obtain Project URL & Publishable Key
1. Open **Project Settings → API** (or **Data API**).
2. Copy **Project URL** (`https://<project-ref>.supabase.co`).
3. Copy the **anon / publishable** key (never use `service_role` in the frontend).

## 3. Configure `.env.local`
Create `.env.local` in the project root (ignored by Git):

```env
VITE_TRANSIT_MODE=cloud
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
```

## 4. Execute SQL Files in Exact Order
Open **Supabase Dashboard → SQL Editor** and run these files in exact order:
1. `supabase/migrations/001_initial_schema.sql`
2. `supabase/migrations/002_security_and_realtime.sql`
3. `supabase/migrations/003_gps_tracking.sql` *(adds `bus_locations`, private `bus_location_sessions`, GPS RPCs, and Realtime)*
4. `supabase/migrations/004_disruptions_community_operator.sql` *(adds `operator_roles`, `service_disruptions`, `community_reports`, `public_community_reports` view, and `operational_events`)*
5. `supabase/migrations/005_smart_booking.sql` *(adds seat layouts, segment seat allocations, bookings, tickets, ticket credentials, and atomic booking/QR RPCs)*
6. `supabase/migrations/006_payments_and_checkout.sql` *(adds `public.payments`, passenger checkout fields, RLS, and `process_demo_checkout` RPC)*
7. `supabase/seed.sql`
8. `supabase/seed_booking_demo.sql` *(optional 10-bus Smart Booking demo dataset)*

## 5. Create Driver Account & Assign Express Bus A
1. Open **Authentication → Users → Add User → Create new user**.
2. Enter the driver's email and password, and confirm the user.
3. Copy the driver's **User UID** (`UUID`).
4. In **SQL Editor**, assign **Express Bus A** (`bus-demo-a`) to that driver:

```sql
INSERT INTO public.driver_assignments (driver_id, bus_id)
VALUES ('PASTE_DRIVER_AUTH_UUID_HERE', 'bus-demo-a')
ON CONFLICT (driver_id, bus_id) DO NOTHING;
```

## 6. Verify Realtime Publication
`002_security_and_realtime.sql` adds `public.bus_trips` to `supabase_realtime`. Verify in **Database → Replication** (or **SQL Editor**):

```sql
SELECT schemaname, tablename
FROM pg_publication_tables
WHERE pubname = 'supabase_realtime';
```

## 7. Test Locally & Verify RLS Permissions
1. Start the app: `npm run dev`.
2. Open `/driver/login` and sign in with the driver account.
3. Confirm only assigned buses (`Express Bus A`) appear in `/driver`.
4. **Live RLS Verification (using browser console or anon/authenticated clients, never `service_role`):**
   - Anonymous passenger: `supabase.from('bus_trips').select('*')` succeeds; `update(...)` fails with permission/RLS error.
   - Assigned driver: `update_driver_bus_trip` succeeds on `bus-demo-a`; attempting to update `bus-demo-b` or modify `route_id` fails.

## 8. Cross-Device Demonstration & Cloud Reset
1. Run `supabase/reset_demo.sql` in **Supabase SQL Editor** (admin-only reset; preserves `driver_assignments` and `auth.users`).
2. **Laptop:** Open `/journey-guardian`, set `Kalmunai → Oluvil`, deadline `+40 min`, budget `Rs. 100`, and activate monitoring on `Express Bus A`.
3. **Smartphone:** Sign in at `/driver/login`, select `Express Bus A`, set **20 min** delay, and click **Update Bus Status**.
4. **Laptop:** Receives the Realtime event without refreshing, flags the deadline risk, and recommends `Local Bus B` with **Use This Alternative**.

## 9. Vercel Environment Variables & Local Demo Mode
- On Vercel (**Project Settings → Environment Variables**), set `VITE_TRANSIT_MODE=cloud`, `VITE_SUPABASE_URL`, and `VITE_SUPABASE_PUBLISHABLE_KEY`.
- To switch back to independent offline demo mode at any time, set `VITE_TRANSIT_MODE=local`.

