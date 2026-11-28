-- GoBus LK 2.0 — Phase 08 Row Level Security, Grants & Realtime Publication
-- Execute in Supabase SQL Editor after 001_initial_schema.sql.

-- 1. Enable RLS on all application-owned tables
ALTER TABLE public.stops ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.routes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.route_stops ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.buses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bus_trips ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.driver_assignments ENABLE ROW LEVEL SECURITY;

-- 2. Tighten PostgreSQL privileges for anon and authenticated roles
REVOKE ALL ON public.stops FROM anon, authenticated;
REVOKE ALL ON public.routes FROM anon, authenticated;
REVOKE ALL ON public.route_stops FROM anon, authenticated;
REVOKE ALL ON public.buses FROM anon, authenticated;
REVOKE ALL ON public.bus_trips FROM anon, authenticated;
REVOKE ALL ON public.driver_assignments FROM anon, authenticated;

GRANT SELECT ON public.stops TO anon, authenticated;
GRANT SELECT ON public.routes TO anon, authenticated;
GRANT SELECT ON public.route_stops TO anon, authenticated;
GRANT SELECT ON public.buses TO anon, authenticated;
GRANT SELECT ON public.bus_trips TO anon, authenticated;

-- Drivers can read their own assignments and update ONLY operational fields on assigned trips
GRANT SELECT ON public.driver_assignments TO authenticated;
GRANT UPDATE (current_stop_index, delay_minutes, delay_reason, crowd_level, status)
  ON public.bus_trips TO authenticated;

REVOKE ALL ON FUNCTION public.update_driver_bus_trip(TEXT, INTEGER, TEXT, INTEGER, INTEGER, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.update_driver_bus_trip(TEXT, INTEGER, TEXT, INTEGER, INTEGER, TEXT, TEXT) TO authenticated;

-- 3. Public Read Policies
DROP POLICY IF EXISTS "Public read stops" ON public.stops;
CREATE POLICY "Public read stops" ON public.stops
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public read routes" ON public.routes;
CREATE POLICY "Public read routes" ON public.routes
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public read route_stops" ON public.route_stops;
CREATE POLICY "Public read route_stops" ON public.route_stops
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public read buses" ON public.buses;
CREATE POLICY "Public read buses" ON public.buses
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public read bus_trips" ON public.bus_trips;
CREATE POLICY "Public read bus_trips" ON public.bus_trips
  FOR SELECT TO anon, authenticated USING (true);

-- 4. Driver Assignment Policies (read own assignments only)
DROP POLICY IF EXISTS "Driver read own assignments" ON public.driver_assignments;
CREATE POLICY "Driver read own assignments" ON public.driver_assignments
  FOR SELECT TO authenticated
  USING (driver_id = auth.uid());

-- 5. Assigned Driver Update Policy on bus_trips
DROP POLICY IF EXISTS "Assigned driver update bus_trips" ON public.bus_trips;
CREATE POLICY "Assigned driver update bus_trips" ON public.bus_trips
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.driver_assignments da
      WHERE da.driver_id = auth.uid()
        AND da.bus_id = bus_trips.bus_id
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.driver_assignments da
      WHERE da.driver_id = auth.uid()
        AND da.bus_id = bus_trips.bus_id
    )
  );

-- 6. Enable Supabase Realtime for bus_trips safely
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'bus_trips'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.bus_trips;
  END IF;
END
$$;

