-- GoBus LK 2.0 — Phase 09: Actual GPS Bus Tracking & Private Sharing Sessions
-- Additive migration. Execute in Supabase SQL Editor after 001 and 002.

-- 1. Latest public vehicle location table (no unlimited history)
CREATE TABLE IF NOT EXISTS public.bus_locations (
  trip_id TEXT PRIMARY KEY REFERENCES public.bus_trips(id) ON DELETE CASCADE,
  latitude DOUBLE PRECISION CHECK (latitude IS NULL OR (latitude >= -90 AND latitude <= 90)),
  longitude DOUBLE PRECISION CHECK (longitude IS NULL OR (longitude >= -180 AND longitude <= 180)),
  accuracy_meters NUMERIC(8,2) CHECK (accuracy_meters IS NULL OR accuracy_meters > 0),
  speed_mps NUMERIC(7,2) CHECK (speed_mps IS NULL OR speed_mps >= 0),
  heading_degrees NUMERIC(6,2) CHECK (heading_degrees IS NULL OR (heading_degrees >= 0 AND heading_degrees <= 360)),
  captured_at TIMESTAMPTZ,
  received_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  sharing_active BOOLEAN NOT NULL DEFAULT FALSE,
  expires_at TIMESTAMPTZ,
  location_source TEXT NOT NULL DEFAULT 'none' CHECK (location_source IN ('browser_geolocation', 'none')),
  revision INTEGER NOT NULL DEFAULT 1 CHECK (revision >= 1),
  CONSTRAINT chk_bus_locations_coords_pair CHECK (
    (latitude IS NULL AND longitude IS NULL) OR (latitude IS NOT NULL AND longitude IS NOT NULL)
  )
);

-- 2. Private tracking sessions table (never publicly readable)
CREATE TABLE IF NOT EXISTS public.bus_location_sessions (
  session_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id TEXT NOT NULL REFERENCES public.bus_trips(id) ON DELETE CASCADE,
  driver_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE INDEX IF NOT EXISTS idx_bus_location_sessions_trip_active
  ON public.bus_location_sessions(trip_id, is_active);

-- 3. Enable RLS and tighten direct table privileges
ALTER TABLE public.bus_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bus_location_sessions ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.bus_locations FROM anon, authenticated;
REVOKE ALL ON public.bus_location_sessions FROM anon, authenticated;

GRANT SELECT ON public.bus_locations TO anon, authenticated;

-- Passengers can read non-expired active GPS records or stopped-sharing notices (whose coords are NULL)
DROP POLICY IF EXISTS "Public read active or stopped bus_locations" ON public.bus_locations;
CREATE POLICY "Public read active or stopped bus_locations" ON public.bus_locations
  FOR SELECT TO anon, authenticated
  USING (
    sharing_active = FALSE
    OR (sharing_active = TRUE AND expires_at IS NOT NULL AND expires_at > NOW())
  );

-- 4. Trigger: clear public GPS & invalidate sessions when a trip completes or is cancelled
CREATE OR REPLACE FUNCTION public.cleanup_location_on_trip_end()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.status IN ('Completed', 'Cancelled') AND OLD.status IS DISTINCT FROM NEW.status THEN
    UPDATE public.bus_location_sessions
    SET is_active = FALSE
    WHERE trip_id = NEW.id AND is_active = TRUE;

    UPDATE public.bus_locations
    SET
      latitude = NULL,
      longitude = NULL,
      accuracy_meters = NULL,
      speed_mps = NULL,
      heading_degrees = NULL,
      sharing_active = FALSE,
      expires_at = NOW(),
      location_source = 'none',
      received_at = NOW(),
      revision = revision + 1
    WHERE trip_id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_cleanup_location_on_trip_end ON public.bus_trips;
CREATE TRIGGER trg_cleanup_location_on_trip_end
  AFTER UPDATE OF status ON public.bus_trips
  FOR EACH ROW
  EXECUTE FUNCTION public.cleanup_location_on_trip_end();

-- 5. RPC: Start authorized GPS sharing session (90-second renewable lease)
CREATE OR REPLACE FUNCTION public.start_trip_location_sharing(p_trip_id TEXT)
RETURNS TABLE(session_id UUID, trip_id TEXT, expires_at TIMESTAMPTZ)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_bus_id TEXT;
  v_status TEXT;
  v_session_id UUID;
  v_expires TIMESTAMPTZ := NOW() + INTERVAL '90 seconds';
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT bt.bus_id, bt.status INTO v_bus_id, v_status
  FROM public.bus_trips bt
  WHERE bt.id = p_trip_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Trip % not found', p_trip_id;
  END IF;

  IF v_status <> 'Active' THEN
    RAISE EXCEPTION 'GPS sharing requires an Active trip (current status: %)', v_status;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.driver_assignments da
    WHERE da.driver_id = v_uid AND da.bus_id = v_bus_id
  ) THEN
    RAISE EXCEPTION 'Not authorized to share location for bus %', v_bus_id;
  END IF;

  -- Supersede any previous active session for this trip
  UPDATE public.bus_location_sessions
  SET is_active = FALSE
  WHERE bus_location_sessions.trip_id = p_trip_id AND is_active = TRUE;

  INSERT INTO public.bus_location_sessions (trip_id, driver_id, expires_at, is_active)
  VALUES (p_trip_id, v_uid, v_expires, TRUE)
  RETURNING bus_location_sessions.session_id INTO v_session_id;

  INSERT INTO public.bus_locations (
    trip_id, sharing_active, expires_at, location_source, received_at, revision
  )
  VALUES (p_trip_id, FALSE, v_expires, 'none', NOW(), 1)
  ON CONFLICT (trip_id) DO UPDATE
  SET
    expires_at = EXCLUDED.expires_at,
    received_at = NOW(),
    revision = public.bus_locations.revision + 1;

  RETURN QUERY SELECT v_session_id, p_trip_id, v_expires;
END;
$$;

-- 6. RPC: Publish validated GPS reading (enforces 4s rate limit, freshness, and active session)
CREATE OR REPLACE FUNCTION public.publish_trip_location(
  p_trip_id TEXT,
  p_session_id UUID,
  p_latitude DOUBLE PRECISION,
  p_longitude DOUBLE PRECISION,
  p_accuracy_meters NUMERIC,
  p_speed_mps NUMERIC DEFAULT NULL,
  p_heading_degrees NUMERIC DEFAULT NULL,
  p_captured_at TIMESTAMPTZ DEFAULT NOW()
)
RETURNS public.bus_locations
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_bus_id TEXT;
  v_status TEXT;
  v_last_received TIMESTAMPTZ;
  v_last_captured TIMESTAMPTZ;
  v_new_expires TIMESTAMPTZ := NOW() + INTERVAL '90 seconds';
  v_result public.bus_locations;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_latitude IS NULL OR p_latitude < -90 OR p_latitude > 90
     OR p_longitude IS NULL OR p_longitude < -180 OR p_longitude > 180 THEN
    RAISE EXCEPTION 'Invalid coordinates';
  END IF;

  IF p_accuracy_meters IS NULL OR p_accuracy_meters <= 0 THEN
    RAISE EXCEPTION 'Invalid accuracy value';
  END IF;

  IF p_speed_mps IS NOT NULL AND p_speed_mps < 0 THEN
    RAISE EXCEPTION 'Invalid speed value';
  END IF;

  IF p_heading_degrees IS NOT NULL AND (p_heading_degrees < 0 OR p_heading_degrees > 360) THEN
    RAISE EXCEPTION 'Invalid heading value';
  END IF;

  IF p_captured_at IS NULL
     OR p_captured_at < NOW() - INTERVAL '30 seconds'
     OR p_captured_at > NOW() + INTERVAL '10 seconds' THEN
    RAISE EXCEPTION 'Stale or invalid reading timestamp';
  END IF;

  SELECT bt.bus_id, bt.status INTO v_bus_id, v_status
  FROM public.bus_trips bt
  WHERE bt.id = p_trip_id;

  IF NOT FOUND OR v_status <> 'Active' THEN
    RAISE EXCEPTION 'Trip % is not active', p_trip_id;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.driver_assignments da
    WHERE da.driver_id = v_uid AND da.bus_id = v_bus_id
  ) THEN
    RAISE EXCEPTION 'Driver assignment invalid or revoked';
  END IF;

  -- Lock active session row
  PERFORM 1
  FROM public.bus_location_sessions s
  WHERE s.session_id = p_session_id
    AND s.trip_id = p_trip_id
    AND s.driver_id = v_uid
    AND s.is_active = TRUE
    AND s.expires_at > NOW()
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'GPS_SESSION_EXPIRED: Sharing session is expired or superseded';
  END IF;

  SELECT bl.received_at, bl.captured_at INTO v_last_received, v_last_captured
  FROM public.bus_locations bl
  WHERE bl.trip_id = p_trip_id
  FOR UPDATE;

  IF v_last_received IS NOT NULL AND v_last_received > NOW() - INTERVAL '4 seconds' THEN
    RAISE EXCEPTION 'RATE_LIMIT: Please wait before publishing another GPS reading';
  END IF;

  IF v_last_captured IS NOT NULL AND p_captured_at < v_last_captured THEN
    RAISE EXCEPTION 'Out-of-order GPS reading rejected';
  END IF;

  UPDATE public.bus_location_sessions
  SET expires_at = v_new_expires
  WHERE session_id = p_session_id;

  UPDATE public.bus_locations
  SET
    latitude = p_latitude,
    longitude = p_longitude,
    accuracy_meters = p_accuracy_meters,
    speed_mps = p_speed_mps,
    heading_degrees = p_heading_degrees,
    captured_at = p_captured_at,
    received_at = NOW(),
    sharing_active = TRUE,
    expires_at = v_new_expires,
    location_source = 'browser_geolocation',
    revision = revision + 1
  WHERE trip_id = p_trip_id
  RETURNING * INTO v_result;

  RETURN v_result;
END;
$$;

-- 7. RPC: Stop authorized GPS sharing and clear exact public coordinates
CREATE OR REPLACE FUNCTION public.stop_trip_location_sharing(
  p_trip_id TEXT,
  p_session_id UUID DEFAULT NULL
)
RETURNS public.bus_locations
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_bus_id TEXT;
  v_result public.bus_locations;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT bt.bus_id INTO v_bus_id
  FROM public.bus_trips bt
  WHERE bt.id = p_trip_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Trip % not found', p_trip_id;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.driver_assignments da
    WHERE da.driver_id = v_uid AND da.bus_id = v_bus_id
  ) THEN
    RAISE EXCEPTION 'Not authorized to stop location sharing for bus %', v_bus_id;
  END IF;

  UPDATE public.bus_location_sessions
  SET is_active = FALSE
  WHERE trip_id = p_trip_id
    AND driver_id = v_uid
    AND (p_session_id IS NULL OR session_id = p_session_id);

  UPDATE public.bus_locations
  SET
    latitude = NULL,
    longitude = NULL,
    accuracy_meters = NULL,
    speed_mps = NULL,
    heading_degrees = NULL,
    sharing_active = FALSE,
    expires_at = NOW(),
    location_source = 'none',
    received_at = NOW(),
    revision = revision + 1
  WHERE trip_id = p_trip_id
  RETURNING * INTO v_result;

  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.start_trip_location_sharing(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.publish_trip_location(TEXT, UUID, DOUBLE PRECISION, DOUBLE PRECISION, NUMERIC, NUMERIC, NUMERIC, TIMESTAMPTZ) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.stop_trip_location_sharing(TEXT, UUID) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.start_trip_location_sharing(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.publish_trip_location(TEXT, UUID, DOUBLE PRECISION, DOUBLE PRECISION, NUMERIC, NUMERIC, NUMERIC, TIMESTAMPTZ) TO authenticated;
GRANT EXECUTE ON FUNCTION public.stop_trip_location_sharing(TEXT, UUID) TO authenticated;

-- 8. Enable Supabase Realtime for bus_locations safely
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'bus_locations'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.bus_locations;
  END IF;
END
$$;

