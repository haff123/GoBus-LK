-- GoBus LK — Phase 16: Smart Bus Booking, Segment Seat Allocation & Digital QR Tickets
-- Additive migration. Execute in Supabase SQL Editor after 004_disruptions_community_operator.sql.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Seat Layouts & Seats
CREATE TABLE IF NOT EXISTS public.seat_layouts (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  total_seats INTEGER NOT NULL CHECK (total_seats > 0),
  rows INTEGER NOT NULL CHECK (rows > 0),
  columns INTEGER NOT NULL CHECK (columns > 0),
  is_demo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.bus_seats (
  id TEXT PRIMARY KEY,
  layout_id TEXT NOT NULL REFERENCES public.seat_layouts(id) ON DELETE CASCADE,
  seat_number TEXT NOT NULL,
  row_number INTEGER NOT NULL CHECK (row_number >= 1),
  col_number INTEGER NOT NULL CHECK (col_number >= 1),
  seat_category TEXT NOT NULL DEFAULT 'Standard' CHECK (seat_category IN ('Standard', 'Window', 'Aisle', 'Priority')),
  is_reservable BOOLEAN NOT NULL DEFAULT TRUE,
  is_accessible BOOLEAN NOT NULL DEFAULT FALSE,
  UNIQUE (layout_id, seat_number)
);

-- 2. Extend bus_trips with reservation settings (default disabled)
ALTER TABLE public.bus_trips
  ADD COLUMN IF NOT EXISTS booking_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS booking_open_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS booking_close_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS booking_policy TEXT NOT NULL DEFAULT 'Pay on Boarding • Free cancellation before boarding',
  ADD COLUMN IF NOT EXISTS seat_layout_id TEXT REFERENCES public.seat_layouts(id),
  ADD COLUMN IF NOT EXISTS is_operator_approved BOOLEAN NOT NULL DEFAULT FALSE;

-- 3. Bookings Table
CREATE TABLE IF NOT EXISTS public.bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_reference TEXT NOT NULL UNIQUE,
  passenger_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  trip_id TEXT NOT NULL REFERENCES public.bus_trips(id) ON DELETE RESTRICT,
  boarding_stop_id TEXT NOT NULL REFERENCES public.stops(id),
  destination_stop_id TEXT NOT NULL REFERENCES public.stops(id),
  boarding_stop_index INTEGER NOT NULL CHECK (boarding_stop_index >= 0),
  destination_stop_index INTEGER NOT NULL CHECK (destination_stop_index > boarding_stop_index),
  passenger_count INTEGER NOT NULL CHECK (passenger_count >= 1 AND passenger_count <= 4),
  total_fare INTEGER NOT NULL CHECK (total_fare >= 0),
  currency TEXT NOT NULL DEFAULT 'LKR' CHECK (currency = 'LKR'),
  booking_status TEXT NOT NULL DEFAULT 'Confirmed' CHECK (
    booking_status IN ('Confirmed', 'Boarded', 'Completed', 'Cancelled', 'Rebooking Required', 'Rebooked', 'Expired', 'No Show')
  ),
  payment_method TEXT NOT NULL DEFAULT 'Pay on Boarding' CHECK (payment_method = 'Pay on Boarding'),
  payment_status TEXT NOT NULL DEFAULT 'Unpaid' CHECK (payment_status IN ('Unpaid', 'Paid', 'Waived')),
  payment_collected_by UUID REFERENCES auth.users(id),
  payment_collected_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  cancelled_at TIMESTAMPTZ,
  cancellation_reason TEXT DEFAULT '',
  rebooked_from_id UUID REFERENCES public.bookings(id),
  idempotency_key TEXT NOT NULL,
  UNIQUE (passenger_id, idempotency_key)
);

-- 4. Booking Seats
CREATE TABLE IF NOT EXISTS public.booking_seats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  trip_id TEXT NOT NULL REFERENCES public.bus_trips(id) ON DELETE RESTRICT,
  seat_id TEXT NOT NULL REFERENCES public.bus_seats(id) ON DELETE RESTRICT,
  boarding_stop_index INTEGER NOT NULL,
  destination_stop_index INTEGER NOT NULL,
  seat_fare INTEGER NOT NULL CHECK (seat_fare >= 0),
  reservation_status TEXT NOT NULL DEFAULT 'Confirmed' CHECK (
    reservation_status IN ('Confirmed', 'Boarded', 'Cancelled', 'Rebooked')
  ),
  UNIQUE (booking_id, seat_id)
);

-- 5. Private Segment-Based Seat Allocations (prevents overlapping double bookings)
CREATE TABLE IF NOT EXISTS public.seat_allocations (
  trip_id TEXT NOT NULL REFERENCES public.bus_trips(id) ON DELETE CASCADE,
  seat_id TEXT NOT NULL REFERENCES public.bus_seats(id) ON DELETE CASCADE,
  segment_index INTEGER NOT NULL CHECK (segment_index >= 0),
  booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  PRIMARY KEY (trip_id, seat_id, segment_index)
);

-- 6. Sanitized Public Seat Availability Projection (zero PII)
CREATE TABLE IF NOT EXISTS public.seat_availability_public (
  trip_id TEXT NOT NULL REFERENCES public.bus_trips(id) ON DELETE CASCADE,
  seat_id TEXT NOT NULL REFERENCES public.bus_seats(id) ON DELETE CASCADE,
  seat_number TEXT NOT NULL,
  occupied_segments INTEGER[] NOT NULL DEFAULT '{}',
  is_reservable BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  revision INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (trip_id, seat_id)
);

-- 7. Digital Tickets & Private Credentials
CREATE TABLE IF NOT EXISTS public.tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  seat_id TEXT NOT NULL REFERENCES public.bus_seats(id) ON DELETE RESTRICT,
  ticket_reference TEXT NOT NULL UNIQUE,
  ticket_status TEXT NOT NULL DEFAULT 'Valid' CHECK (
    ticket_status IN ('Valid', 'Boarded', 'Cancelled', 'Rebooked', 'Expired')
  ),
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  valid_until TIMESTAMPTZ NOT NULL,
  boarded_at TIMESTAMPTZ,
  verified_by UUID REFERENCES auth.users(id),
  UNIQUE (booking_id, seat_id)
);

CREATE TABLE IF NOT EXISTS public.ticket_credentials (
  ticket_id UUID PRIMARY KEY REFERENCES public.tickets(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. RLS Policies & Privilege Tightening
ALTER TABLE public.seat_layouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bus_seats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_seats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seat_allocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seat_availability_public ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ticket_credentials ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.seat_layouts FROM anon, authenticated;
REVOKE ALL ON public.bus_seats FROM anon, authenticated;
REVOKE ALL ON public.bookings FROM anon, authenticated;
REVOKE ALL ON public.booking_seats FROM anon, authenticated;
REVOKE ALL ON public.seat_allocations FROM anon, authenticated;
REVOKE ALL ON public.seat_availability_public FROM anon, authenticated;
REVOKE ALL ON public.tickets FROM anon, authenticated;
REVOKE ALL ON public.ticket_credentials FROM anon, authenticated;

GRANT SELECT ON public.seat_layouts TO anon, authenticated;
GRANT SELECT ON public.bus_seats TO anon, authenticated;
GRANT SELECT ON public.seat_availability_public TO anon, authenticated;
GRANT SELECT ON public.bookings TO authenticated;
GRANT SELECT ON public.booking_seats TO authenticated;
GRANT SELECT ON public.tickets TO authenticated;

CREATE POLICY "Public read seat_layouts" ON public.seat_layouts FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Public read bus_seats" ON public.bus_seats FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Public read seat_availability_public" ON public.seat_availability_public FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "Passenger read own bookings" ON public.bookings
  FOR SELECT TO authenticated
  USING (
    passenger_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.bus_trips bt
      JOIN public.driver_assignments da ON da.bus_id = bt.bus_id
      WHERE bt.id = bookings.trip_id AND da.driver_id = auth.uid()
    )
    OR EXISTS (SELECT 1 FROM public.operator_roles op WHERE op.user_id = auth.uid())
  );

CREATE POLICY "Passenger read own booking_seats" ON public.booking_seats
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.bookings b
      WHERE b.id = booking_seats.booking_id AND b.passenger_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.bus_trips bt
      JOIN public.driver_assignments da ON da.bus_id = bt.bus_id
      WHERE bt.id = booking_seats.trip_id AND da.driver_id = auth.uid()
    )
  );

CREATE POLICY "Passenger read own tickets" ON public.tickets
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.bookings b
      WHERE b.id = tickets.booking_id AND b.passenger_id = auth.uid()
    )
  );

-- 9. Seed 32-seat sample layout (8 rows x 4 seats)
INSERT INTO public.seat_layouts (id, name, total_seats, rows, columns, is_demo)
VALUES ('layout-32-standard', 'Standard 32-Seat Coach (Sample)', 32, 8, 4, TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.bus_seats (id, layout_id, seat_number, row_number, col_number, seat_category, is_reservable)
SELECT
  'layout-32-standard-s' || n,
  'layout-32-standard',
  n::TEXT,
  ((n - 1) / 4) + 1,
  ((n - 1) % 4) + 1,
  CASE WHEN ((n - 1) % 4) IN (0, 3) THEN 'Window' ELSE 'Aisle' END,
  TRUE
FROM generate_series(1, 32) AS n
ON CONFLICT (id) DO NOTHING;

-- Enable demo booking on Express Bus A, Local Bus B, and Eastern Express 98
UPDATE public.bus_trips
SET booking_enabled = TRUE, seat_layout_id = 'layout-32-standard', is_operator_approved = FALSE
WHERE id IN ('bus-demo-a', 'bus-demo-b', 'bus-batti-akka-1');

-- Initialize public seat availability projection
INSERT INTO public.seat_availability_public (trip_id, seat_id, seat_number, occupied_segments, is_reservable)
SELECT bt.id, bs.id, bs.seat_number, '{}', bs.is_reservable
FROM public.bus_trips bt
JOIN public.bus_seats bs ON bs.layout_id = bt.seat_layout_id
WHERE bt.booking_enabled = TRUE
ON CONFLICT (trip_id, seat_id) DO NOTHING;

-- 10. Atomic Booking RPC (with segment locking & idempotency)
CREATE OR REPLACE FUNCTION public.create_bus_booking(
  p_trip_id TEXT,
  p_boarding_stop_id TEXT,
  p_destination_stop_id TEXT,
  p_seat_ids TEXT[],
  p_idempotency_key TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_trip public.bus_trips;
  v_board_idx INTEGER;
  v_dest_idx INTEGER;
  v_seat_count INTEGER;
  v_base_fare INTEGER;
  v_seat_fare INTEGER;
  v_total_fare INTEGER;
  v_booking_id UUID;
  v_booking_ref TEXT;
  v_existing public.bookings;
  v_seat_id TEXT;
  v_seg INTEGER;
  v_ticket_id UUID;
  v_ticket_ref TEXT;
  v_raw_token TEXT;
  v_tickets_out JSONB := '[]'::JSONB;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to book seats';
  END IF;

  IF p_seat_ids IS NULL OR array_length(p_seat_ids, 1) IS NULL THEN
    RAISE EXCEPTION 'Select at least one seat';
  END IF;
  v_seat_count := array_length(p_seat_ids, 1);
  IF v_seat_count > 4 THEN
    RAISE EXCEPTION 'Maximum 4 seats per booking';
  END IF;

  -- Idempotency check
  SELECT * INTO v_existing
  FROM public.bookings
  WHERE passenger_id = v_uid AND idempotency_key = p_idempotency_key;

  IF FOUND THEN
    RETURN jsonb_build_object('booking_id', v_existing.id, 'booking_reference', v_existing.booking_reference, 'idempotent', TRUE);
  END IF;

  SELECT * INTO v_trip FROM public.bus_trips WHERE id = p_trip_id FOR UPDATE;
  IF NOT FOUND OR NOT v_trip.booking_enabled THEN
    RAISE EXCEPTION 'Reservations are not enabled for this trip';
  END IF;
  IF v_trip.status IN ('Completed', 'Cancelled') THEN
    RAISE EXCEPTION 'Trip is no longer available for booking';
  END IF;

  SELECT stop_order INTO v_board_idx FROM public.route_stops WHERE route_id = v_trip.route_id AND stop_id = p_boarding_stop_id;
  SELECT stop_order INTO v_dest_idx FROM public.route_stops WHERE route_id = v_trip.route_id AND stop_id = p_destination_stop_id;

  IF v_board_idx IS NULL OR v_dest_idx IS NULL OR v_board_idx >= v_dest_idx THEN
    RAISE EXCEPTION 'Invalid boarding or destination stop for this route';
  END IF;

  IF v_trip.status = 'Active' AND v_trip.current_stop_index > v_board_idx THEN
    RAISE EXCEPTION 'Bus has already passed the selected boarding stop';
  END IF;

  SELECT COALESCE(SUM(fare_to_next_lkr), 0) INTO v_base_fare
  FROM public.route_stops
  WHERE route_id = v_trip.route_id AND stop_order >= v_board_idx AND stop_order < v_dest_idx;

  v_seat_fare := GREATEST(0, ROUND((v_base_fare * v_trip.fare_multiplier) / 5.0) * 5);
  v_total_fare := v_seat_fare * v_seat_count;
  v_booking_ref := 'GB-' || UPPER(SUBSTRING(encode(gen_random_bytes(4), 'hex') FROM 1 FOR 6));

  INSERT INTO public.bookings (
    booking_reference, passenger_id, trip_id, boarding_stop_id, destination_stop_id,
    boarding_stop_index, destination_stop_index, passenger_count, total_fare, idempotency_key
  ) VALUES (
    v_booking_ref, v_uid, p_trip_id, p_boarding_stop_id, p_destination_stop_id,
    v_board_idx, v_dest_idx, v_seat_count, v_total_fare, p_idempotency_key
  ) RETURNING id INTO v_booking_id;

  FOREACH v_seat_id IN ARRAY p_seat_ids LOOP
    IF NOT EXISTS (
      SELECT 1 FROM public.bus_seats WHERE id = v_seat_id AND layout_id = v_trip.seat_layout_id AND is_reservable = TRUE
    ) THEN
      RAISE EXCEPTION 'Invalid or non-reservable seat: %', v_seat_id;
    END IF;

    INSERT INTO public.booking_seats (booking_id, trip_id, seat_id, boarding_stop_index, destination_stop_index, seat_fare)
    VALUES (v_booking_id, p_trip_id, v_seat_id, v_board_idx, v_dest_idx, v_seat_fare);

    FOR v_seg IN v_board_idx .. (v_dest_idx - 1) LOOP
      BEGIN
        INSERT INTO public.seat_allocations (trip_id, seat_id, segment_index, booking_id)
        VALUES (p_trip_id, v_seat_id, v_seg, v_booking_id);
      EXCEPTION WHEN unique_violation THEN
        RAISE EXCEPTION 'SEAT_CONFLICT: This seat has just been reserved by another passenger. Please select another seat.';
      END;
    END LOOP;

    UPDATE public.seat_availability_public sap
    SET
      occupied_segments = (
        SELECT COALESCE(ARRAY_AGG(DISTINCT sa.segment_index ORDER BY sa.segment_index), '{}')
        FROM public.seat_allocations sa
        WHERE sa.trip_id = p_trip_id AND sa.seat_id = v_seat_id
      ),
      updated_at = NOW(),
      revision = sap.revision + 1
    WHERE sap.trip_id = p_trip_id AND sap.seat_id = v_seat_id;

    v_ticket_ref := 'TKT-' || UPPER(SUBSTRING(encode(gen_random_bytes(4), 'hex') FROM 1 FOR 6));
    v_raw_token := 'gbk_v1_' || encode(gen_random_bytes(24), 'hex');

    INSERT INTO public.tickets (booking_id, seat_id, ticket_reference, valid_until)
    VALUES (v_booking_id, v_seat_id, v_ticket_ref, v_trip.scheduled_start_at + INTERVAL '6 hours')
    RETURNING id INTO v_ticket_id;

    INSERT INTO public.ticket_credentials (ticket_id, token_hash)
    VALUES (v_ticket_id, encode(digest(v_raw_token, 'sha256'), 'hex'));

    v_tickets_out := v_tickets_out || jsonb_build_object(
      'ticket_id', v_ticket_id,
      'ticket_reference', v_ticket_ref,
      'seat_id', v_seat_id,
      'qr_token', v_raw_token
    );
  END LOOP;

  RETURN jsonb_build_object(
    'booking_id', v_booking_id,
    'booking_reference', v_booking_ref,
    'total_fare', v_total_fare,
    'tickets', v_tickets_out
  );
END;
$$;

-- 11. Atomic Cancellation RPC
CREATE OR REPLACE FUNCTION public.cancel_bus_booking(
  p_booking_id UUID,
  p_reason TEXT DEFAULT ''
)
RETURNS public.bookings
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_booking public.bookings;
  v_seat RECORD;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_booking FROM public.bookings WHERE id = p_booking_id FOR UPDATE;
  IF NOT FOUND OR v_booking.passenger_id <> v_uid THEN
    RAISE EXCEPTION 'Booking not found';
  END IF;
  IF v_booking.booking_status NOT IN ('Confirmed', 'Rebooking Required') THEN
    RAISE EXCEPTION 'Only unboarded confirmed bookings can be cancelled';
  END IF;

  UPDATE public.bookings
  SET booking_status = 'Cancelled', cancelled_at = NOW(), updated_at = NOW(), cancellation_reason = COALESCE(p_reason, '')
  WHERE id = p_booking_id
  RETURNING * INTO v_booking;

  UPDATE public.booking_seats SET reservation_status = 'Cancelled' WHERE booking_id = p_booking_id;
  UPDATE public.tickets SET ticket_status = 'Cancelled' WHERE booking_id = p_booking_id;

  DELETE FROM public.seat_allocations WHERE booking_id = p_booking_id;

  FOR v_seat IN SELECT seat_id FROM public.booking_seats WHERE booking_id = p_booking_id LOOP
    UPDATE public.seat_availability_public sap
    SET
      occupied_segments = (
        SELECT COALESCE(ARRAY_AGG(DISTINCT sa.segment_index ORDER BY sa.segment_index), '{}')
        FROM public.seat_allocations sa
        WHERE sa.trip_id = v_booking.trip_id AND sa.seat_id = v_seat.seat_id
      ),
      updated_at = NOW(),
      revision = sap.revision + 1
    WHERE sap.trip_id = v_booking.trip_id AND sap.seat_id = v_seat.seat_id;
  END LOOP;

  RETURN v_booking;
END;
$$;

-- 12. Atomic Rebooking RPC
CREATE OR REPLACE FUNCTION public.rebook_bus_journey(
  p_original_booking_id UUID,
  p_new_trip_id TEXT,
  p_boarding_stop_id TEXT,
  p_destination_stop_id TEXT,
  p_seat_ids TEXT[],
  p_idempotency_key TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_orig public.bookings;
  v_created JSONB;
  v_seat RECORD;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_orig FROM public.bookings WHERE id = p_original_booking_id FOR UPDATE;
  IF NOT FOUND OR v_orig.passenger_id <> v_uid THEN
    RAISE EXCEPTION 'Original booking not found';
  END IF;
  IF v_orig.booking_status IN ('Boarded', 'Completed', 'Cancelled', 'Rebooked') THEN
    RAISE EXCEPTION 'Original booking is not eligible for rebooking';
  END IF;

  -- Create replacement booking (rolls back entire transaction if seat conflict occurs)
  v_created := public.create_bus_booking(
    p_new_trip_id, p_boarding_stop_id, p_destination_stop_id, p_seat_ids, p_idempotency_key
  );

  UPDATE public.bookings
  SET rebooked_from_id = p_original_booking_id
  WHERE id = (v_created->>'booking_id')::UUID;

  UPDATE public.bookings
  SET booking_status = 'Rebooked', updated_at = NOW()
  WHERE id = p_original_booking_id;

  UPDATE public.booking_seats SET reservation_status = 'Rebooked' WHERE booking_id = p_original_booking_id;
  UPDATE public.tickets SET ticket_status = 'Rebooked' WHERE booking_id = p_original_booking_id;
  DELETE FROM public.seat_allocations WHERE booking_id = p_original_booking_id;

  FOR v_seat IN SELECT seat_id FROM public.booking_seats WHERE booking_id = p_original_booking_id LOOP
    UPDATE public.seat_availability_public sap
    SET
      occupied_segments = (
        SELECT COALESCE(ARRAY_AGG(DISTINCT sa.segment_index ORDER BY sa.segment_index), '{}')
        FROM public.seat_allocations sa
        WHERE sa.trip_id = v_orig.trip_id AND sa.seat_id = v_seat.seat_id
      ),
      updated_at = NOW(),
      revision = sap.revision + 1
    WHERE sap.trip_id = v_orig.trip_id AND sap.seat_id = v_seat.seat_id;
  END LOOP;

  RETURN v_created;
END;
$$;

-- 13. Server-Side Driver Ticket Verification & Boarding RPC
CREATE OR REPLACE FUNCTION public.verify_bus_ticket(
  p_ticket_token TEXT,
  p_trip_id TEXT,
  p_confirm_boarding BOOLEAN DEFAULT FALSE,
  p_collect_payment BOOLEAN DEFAULT FALSE
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_hash TEXT;
  v_ticket public.tickets;
  v_booking public.bookings;
  v_bus_id TEXT;
  v_seat_num TEXT;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Driver authentication required';
  END IF;

  SELECT bus_id INTO v_bus_id FROM public.bus_trips WHERE id = p_trip_id;
  IF NOT FOUND OR NOT EXISTS (
    SELECT 1 FROM public.driver_assignments WHERE driver_id = v_uid AND bus_id = v_bus_id
  ) THEN
    RETURN jsonb_build_object('result', 'Unauthorized Driver');
  END IF;

  v_hash := encode(digest(COALESCE(p_ticket_token, ''), 'sha256'), 'hex');

  SELECT t.* INTO v_ticket
  FROM public.ticket_credentials tc
  JOIN public.tickets t ON t.id = tc.ticket_id
  WHERE tc.token_hash = v_hash
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('result', 'Invalid Ticket');
  END IF;

  SELECT * INTO v_booking FROM public.bookings WHERE id = v_ticket.booking_id FOR UPDATE;
  SELECT seat_number INTO v_seat_num FROM public.bus_seats WHERE id = v_ticket.seat_id;

  IF v_booking.trip_id <> p_trip_id THEN
    RETURN jsonb_build_object('result', 'Wrong Bus', 'booking_reference', v_booking.booking_reference);
  END IF;

  IF v_ticket.ticket_status = 'Boarded' THEN
    RETURN jsonb_build_object(
      'result', 'Already Boarded',
      'ticket_reference', v_ticket.ticket_reference,
      'booking_reference', v_booking.booking_reference,
      'seat_number', v_seat_num,
      'boarded_at', v_ticket.boarded_at
    );
  END IF;

  IF v_ticket.ticket_status IN ('Cancelled', 'Rebooked') OR v_booking.booking_status IN ('Cancelled', 'Rebooked') THEN
    RETURN jsonb_build_object('result', 'Cancelled Ticket', 'booking_reference', v_booking.booking_reference);
  END IF;

  IF v_ticket.valid_until < NOW() THEN
    RETURN jsonb_build_object('result', 'Expired Ticket', 'booking_reference', v_booking.booking_reference);
  END IF;

  IF p_collect_payment AND v_booking.payment_status = 'Unpaid' THEN
    UPDATE public.bookings
    SET payment_status = 'Paid', payment_collected_by = v_uid, payment_collected_at = NOW(), updated_at = NOW()
    WHERE id = v_booking.id
    RETURNING * INTO v_booking;
  END IF;

  IF p_confirm_boarding THEN
    UPDATE public.tickets
    SET ticket_status = 'Boarded', boarded_at = NOW(), verified_by = v_uid
    WHERE id = v_ticket.id
    RETURNING * INTO v_ticket;

    UPDATE public.booking_seats
    SET reservation_status = 'Boarded'
    WHERE booking_id = v_booking.id AND seat_id = v_ticket.seat_id;

    IF NOT EXISTS (
      SELECT 1 FROM public.tickets WHERE booking_id = v_booking.id AND ticket_status <> 'Boarded'
    ) THEN
      UPDATE public.bookings SET booking_status = 'Boarded', updated_at = NOW() WHERE id = v_booking.id
      RETURNING * INTO v_booking;
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'result', 'Valid Ticket',
    'ticket_id', v_ticket.id,
    'ticket_reference', v_ticket.ticket_reference,
    'ticket_status', v_ticket.ticket_status,
    'booking_reference', v_booking.booking_reference,
    'boarding_stop_id', v_booking.boarding_stop_id,
    'destination_stop_id', v_booking.destination_stop_id,
    'seat_number', v_seat_num,
    'fare_due', v_booking.total_fare,
    'payment_status', v_booking.payment_status,
    'boarded_at', v_ticket.boarded_at
  );
END;
$$;

REVOKE ALL ON FUNCTION public.create_bus_booking(TEXT, TEXT, TEXT, TEXT[], TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.cancel_bus_booking(UUID, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.rebook_bus_journey(UUID, TEXT, TEXT, TEXT, TEXT[], TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.verify_bus_ticket(TEXT, TEXT, BOOLEAN, BOOLEAN) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.create_bus_booking(TEXT, TEXT, TEXT, TEXT[], TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_bus_booking(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.rebook_bus_journey(UUID, TEXT, TEXT, TEXT, TEXT[], TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.verify_bus_ticket(TEXT, TEXT, BOOLEAN, BOOLEAN) TO authenticated;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'seat_availability_public'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.seat_availability_public;
  END IF;
END
$$;

