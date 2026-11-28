-- GoBus LK 2.0 — Phase 08 Initial PostgreSQL Schema
-- Execute in Supabase SQL Editor before 002_security_and_realtime.sql.

CREATE TABLE IF NOT EXISTS public.stops (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  tamil_name TEXT,
  sinhala_name TEXT,
  latitude DOUBLE PRECISION CHECK (latitude IS NULL OR (latitude >= -90 AND latitude <= 90)),
  longitude DOUBLE PRECISION CHECK (longitude IS NULL OR (longitude >= -180 AND longitude <= 180)),
  is_approximate BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.routes (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  origin_stop_id TEXT NOT NULL REFERENCES public.stops(id) ON UPDATE CASCADE,
  destination_stop_id TEXT NOT NULL REFERENCES public.stops(id) ON UPDATE CASCADE,
  route_variant TEXT NOT NULL DEFAULT 'Standard',
  is_demo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.route_stops (
  route_id TEXT NOT NULL REFERENCES public.routes(id) ON DELETE CASCADE,
  stop_id TEXT NOT NULL REFERENCES public.stops(id) ON UPDATE CASCADE,
  stop_order INTEGER NOT NULL CHECK (stop_order >= 0),
  duration_to_next_min INTEGER NOT NULL DEFAULT 0 CHECK (duration_to_next_min >= 0),
  fare_to_next_lkr INTEGER NOT NULL DEFAULT 0 CHECK (fare_to_next_lkr >= 0),
  PRIMARY KEY (route_id, stop_order),
  UNIQUE (route_id, stop_id)
);

CREATE TABLE IF NOT EXISTS public.buses (
  id TEXT PRIMARY KEY,
  registration_number TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  bus_type TEXT NOT NULL CHECK (bus_type IN ('Express', 'Local')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.bus_trips (
  id TEXT PRIMARY KEY,
  bus_id TEXT NOT NULL REFERENCES public.buses(id) ON DELETE CASCADE,
  route_id TEXT NOT NULL REFERENCES public.routes(id) ON DELETE RESTRICT,
  scheduled_start_at TIMESTAMPTZ NOT NULL,
  stop_offsets INTEGER[] NOT NULL,
  fare_multiplier NUMERIC(6,4) NOT NULL DEFAULT 1.0000 CHECK (fare_multiplier > 0),
  current_stop_index INTEGER NOT NULL DEFAULT 0 CHECK (current_stop_index >= 0),
  delay_minutes INTEGER NOT NULL DEFAULT 0 CHECK (delay_minutes >= 0 AND delay_minutes <= 180),
  delay_reason TEXT NOT NULL DEFAULT '',
  crowd_level TEXT NOT NULL DEFAULT 'Low' CHECK (crowd_level IN ('Low', 'Medium', 'Full')),
  status TEXT NOT NULL DEFAULT 'Scheduled' CHECK (status IN ('Scheduled', 'Active', 'Completed', 'Cancelled')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  revision INTEGER NOT NULL DEFAULT 1 CHECK (revision >= 1),
  is_demo BOOLEAN NOT NULL DEFAULT TRUE,
  -- Reserved nullable GPS fields for Phase 09 (not writable by drivers in Phase 08)
  latitude DOUBLE PRECISION CHECK (latitude IS NULL OR (latitude >= -90 AND latitude <= 90)),
  longitude DOUBLE PRECISION CHECK (longitude IS NULL OR (longitude >= -180 AND longitude <= 180)),
  accuracy_meters DOUBLE PRECISION CHECK (accuracy_meters IS NULL OR accuracy_meters >= 0),
  location_updated_at TIMESTAMPTZ,
  location_source TEXT
);

CREATE TABLE IF NOT EXISTS public.driver_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  driver_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  bus_id TEXT NOT NULL REFERENCES public.buses(id) ON DELETE CASCADE,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (driver_id, bus_id)
);

CREATE INDEX IF NOT EXISTS idx_bus_trips_route_id ON public.bus_trips(route_id);
CREATE INDEX IF NOT EXISTS idx_bus_trips_bus_id ON public.bus_trips(bus_id);
CREATE INDEX IF NOT EXISTS idx_driver_assignments_driver_id ON public.driver_assignments(driver_id);

-- Server-side trigger enforcing journey state transitions, stop bounds,
-- protected columns, server timestamps, and monotonic revision bumps.
CREATE OR REPLACE FUNCTION public.validate_bus_trip_update()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_stop_count INTEGER;
  v_is_admin_reset BOOLEAN := current_setting('gobus.admin_reset', true) = 'true';
BEGIN
  SELECT COUNT(*) INTO v_stop_count
  FROM public.route_stops
  WHERE route_id = NEW.route_id;

  IF v_stop_count > 0 AND (NEW.current_stop_index < 0 OR NEW.current_stop_index >= v_stop_count) THEN
    RAISE EXCEPTION 'current_stop_index % is out of bounds for route %', NEW.current_stop_index, NEW.route_id;
  END IF;

  IF NOT v_is_admin_reset THEN
    -- Protect immutable / admin-only / Phase 09 GPS columns
    IF NEW.id IS DISTINCT FROM OLD.id
       OR NEW.bus_id IS DISTINCT FROM OLD.bus_id
       OR NEW.route_id IS DISTINCT FROM OLD.route_id
       OR NEW.scheduled_start_at IS DISTINCT FROM OLD.scheduled_start_at
       OR NEW.stop_offsets IS DISTINCT FROM OLD.stop_offsets
       OR NEW.fare_multiplier IS DISTINCT FROM OLD.fare_multiplier
       OR NEW.is_demo IS DISTINCT FROM OLD.is_demo
       OR NEW.latitude IS DISTINCT FROM OLD.latitude
       OR NEW.longitude IS DISTINCT FROM OLD.longitude
       OR NEW.accuracy_meters IS DISTINCT FROM OLD.accuracy_meters
       OR NEW.location_updated_at IS DISTINCT FROM OLD.location_updated_at
       OR NEW.location_source IS DISTINCT FROM OLD.location_source THEN
      RAISE EXCEPTION 'Protected bus_trips columns cannot be modified by drivers';
    END IF;

    -- Validate status transitions
    IF OLD.status = 'Completed' AND NEW.status <> 'Completed' THEN
      RAISE EXCEPTION 'Completed journeys cannot change status';
    END IF;
    IF OLD.status = 'Cancelled' AND NEW.status <> 'Cancelled' THEN
      RAISE EXCEPTION 'Cancelled journeys cannot change status';
    END IF;
    IF OLD.status = 'Scheduled' AND NEW.status NOT IN ('Scheduled', 'Active', 'Cancelled') THEN
      RAISE EXCEPTION 'Invalid transition from Scheduled to %', NEW.status;
    END IF;
    IF OLD.status = 'Active' AND NEW.status NOT IN ('Active', 'Completed', 'Cancelled') THEN
      RAISE EXCEPTION 'Invalid transition from Active to %', NEW.status;
    END IF;

    -- Prevent backward stop movement on Active journeys
    IF OLD.status = 'Active' AND NEW.current_stop_index < OLD.current_stop_index THEN
      RAISE EXCEPTION 'Cannot move backward from stop % to % during an active journey', OLD.current_stop_index, NEW.current_stop_index;
    END IF;
  END IF;

  NEW.updated_at := NOW();
  NEW.revision := OLD.revision + 1;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_validate_bus_trip_update ON public.bus_trips;
CREATE TRIGGER trg_validate_bus_trip_update
  BEFORE UPDATE ON public.bus_trips
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_bus_trip_update();

-- Optimistic-concurrency RPC for authenticated drivers
CREATE OR REPLACE FUNCTION public.update_driver_bus_trip(
  p_trip_id TEXT,
  p_expected_revision INTEGER,
  p_status TEXT DEFAULT NULL,
  p_current_stop_index INTEGER DEFAULT NULL,
  p_delay_minutes INTEGER DEFAULT NULL,
  p_delay_reason TEXT DEFAULT NULL,
  p_crowd_level TEXT DEFAULT NULL
)
RETURNS public.bus_trips
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_updated public.bus_trips;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  UPDATE public.bus_trips bt
  SET
    status = COALESCE(p_status, bt.status),
    current_stop_index = COALESCE(p_current_stop_index, bt.current_stop_index),
    delay_minutes = COALESCE(p_delay_minutes, bt.delay_minutes),
    delay_reason = CASE
      WHEN COALESCE(p_delay_minutes, bt.delay_minutes) = 0 THEN ''
      ELSE COALESCE(p_delay_reason, bt.delay_reason)
    END,
    crowd_level = COALESCE(p_crowd_level, bt.crowd_level)
  WHERE bt.id = p_trip_id
    AND bt.revision = p_expected_revision
    AND EXISTS (
      SELECT 1
      FROM public.driver_assignments da
      WHERE da.driver_id = v_uid
        AND da.bus_id = bt.bus_id
    )
  RETURNING * INTO v_updated;

  IF NOT FOUND THEN
    IF NOT EXISTS (SELECT 1 FROM public.bus_trips WHERE id = p_trip_id) THEN
      RAISE EXCEPTION 'Bus trip % not found', p_trip_id;
    ELSIF NOT EXISTS (
      SELECT 1
      FROM public.bus_trips bt
      JOIN public.driver_assignments da ON da.bus_id = bt.bus_id
      WHERE bt.id = p_trip_id AND da.driver_id = v_uid
    ) THEN
      RAISE EXCEPTION 'Not authorized to update bus trip %', p_trip_id;
    ELSE
      RAISE EXCEPTION 'REVISION_CONFLICT: Bus trip % was updated by another session. Please reload.', p_trip_id;
    END IF;
  END IF;

  RETURN v_updated;
END;
$$;

