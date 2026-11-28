-- GoBus LK — Phase 16.2: Payment & Checkout System (Additive Migration)
-- Execute in Supabase SQL Editor AFTER 005_smart_booking.sql.
-- Safe: Preserves existing bookings, tickets, seat_allocations, and RLS protections.

-- 1. Extend public.bookings for passenger checkout details and Phase 16.2 payment methods/statuses
ALTER TABLE public.bookings
  ADD COLUMN IF NOT EXISTS passenger_name TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS passenger_email TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS passenger_phone TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS seat_passenger_names JSONB DEFAULT '[]'::JSONB;

ALTER TABLE public.bookings DROP CONSTRAINT IF EXISTS bookings_payment_method_check;
ALTER TABLE public.bookings
  ADD CONSTRAINT bookings_payment_method_check
  CHECK (payment_method IN ('Pay on Boarding', 'Demo Card', 'Demo QR', 'Demo Bank Transfer'));

ALTER TABLE public.bookings DROP CONSTRAINT IF EXISTS bookings_payment_status_check;
ALTER TABLE public.bookings
  ADD CONSTRAINT bookings_payment_status_check
  CHECK (payment_status IN ('Pending', 'Unpaid', 'Paid', 'Failed', 'Cancelled', 'Demo Success'));

-- 2. Create public.payments table (zero card numbers, CVVs, or secret keys)
CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  passenger_id UUID NOT NULL REFERENCES auth.users(id),
  amount NUMERIC(10, 2) NOT NULL CHECK (amount >= 0),
  currency TEXT NOT NULL DEFAULT 'LKR' CHECK (currency = 'LKR'),
  payment_method TEXT NOT NULL CHECK (
    payment_method IN ('Pay on Boarding', 'Demo Card', 'Demo QR', 'Demo Bank Transfer')
  ),
  payment_status TEXT NOT NULL CHECK (
    payment_status IN ('Pending', 'Unpaid', 'Paid', 'Failed', 'Cancelled', 'Demo Success')
  ),
  payment_reference TEXT NOT NULL UNIQUE,
  idempotency_key TEXT NOT NULL,
  is_demo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  UNIQUE (passenger_id, idempotency_key)
);

-- 3. Enable Row Level Security on public.payments
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Passengers read own payments" ON public.payments;
CREATE POLICY "Passengers read own payments"
  ON public.payments
  FOR SELECT
  TO authenticated
  USING (passenger_id = auth.uid());

-- No direct INSERT/UPDATE/DELETE policies for ordinary passengers:
-- Payments can only be created/updated via SECURITY DEFINER RPCs.

-- 4. Atomic Checkout & Demo Payment RPC (transactional: booking + seats + tickets + payment)
CREATE OR REPLACE FUNCTION public.process_demo_checkout(
  p_trip_id TEXT,
  p_boarding_stop_id TEXT,
  p_destination_stop_id TEXT,
  p_seat_ids TEXT[],
  p_idempotency_key TEXT,
  p_payment_method TEXT DEFAULT 'Pay on Boarding',
  p_passenger_name TEXT DEFAULT '',
  p_passenger_email TEXT DEFAULT '',
  p_passenger_phone TEXT DEFAULT '',
  p_seat_passenger_names JSONB DEFAULT '[]'::JSONB,
  p_simulate_failure BOOLEAN DEFAULT FALSE
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_existing_payment public.payments%ROWTYPE;
  v_booking_result JSONB;
  v_booking_id UUID;
  v_total_fare NUMERIC(10, 2);
  v_payment_id UUID;
  v_payment_ref TEXT;
  v_payment_status TEXT;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'AUTH_REQUIRED: Passenger authentication is required.';
  END IF;

  IF p_payment_method NOT IN ('Pay on Boarding', 'Demo Card', 'Demo QR', 'Demo Bank Transfer') THEN
    RAISE EXCEPTION 'INVALID_PAYMENT_METHOD: Unsupported payment method.';
  END IF;

  IF p_simulate_failure THEN
    RAISE EXCEPTION 'DEMO_PAYMENT_FAILED: Simulated payment failure. No reservation was created.';
  END IF;

  -- Idempotent return if checkout already completed
  SELECT * INTO v_existing_payment
  FROM public.payments
  WHERE passenger_id = v_user_id AND idempotency_key = p_idempotency_key;

  IF FOUND THEN
    RETURN jsonb_build_object(
      'booking_id', v_existing_payment.booking_id,
      'payment_id', v_existing_payment.id,
      'payment_reference', v_existing_payment.payment_reference,
      'payment_method', v_existing_payment.payment_method,
      'payment_status', v_existing_payment.payment_status,
      'amount', v_existing_payment.amount,
      'idempotent', TRUE
    );
  END IF;

  -- Delegate atomic seat allocation, fare computation, booking & ticket creation
  v_booking_result := public.create_bus_booking(
    p_trip_id,
    p_boarding_stop_id,
    p_destination_stop_id,
    p_seat_ids,
    p_idempotency_key
  );

  v_booking_id := (v_booking_result->>'booking_id')::UUID;
  v_total_fare := COALESCE((v_booking_result->>'total_fare')::NUMERIC(10, 2), 0);

  v_payment_status := CASE
    WHEN p_payment_method = 'Pay on Boarding' THEN 'Unpaid'
    ELSE 'Demo Success'
  END;

  UPDATE public.bookings
  SET
    payment_method = p_payment_method,
    payment_status = v_payment_status,
    passenger_name = COALESCE(p_passenger_name, ''),
    passenger_email = COALESCE(p_passenger_email, ''),
    passenger_phone = COALESCE(p_passenger_phone, ''),
    seat_passenger_names = COALESCE(p_seat_passenger_names, '[]'::JSONB),
    updated_at = NOW()
  WHERE id = v_booking_id;

  v_payment_ref := 'PAY-' || UPPER(SUBSTRING(REPLACE(gen_random_uuid()::TEXT, '-', '') FROM 1 FOR 8));

  INSERT INTO public.payments (
    booking_id,
    passenger_id,
    amount,
    currency,
    payment_method,
    payment_status,
    payment_reference,
    idempotency_key,
    is_demo,
    completed_at
  ) VALUES (
    v_booking_id,
    v_user_id,
    v_total_fare,
    'LKR',
    p_payment_method,
    v_payment_status,
    v_payment_ref,
    p_idempotency_key,
    TRUE,
    CASE WHEN v_payment_status = 'Demo Success' THEN NOW() ELSE NULL END
  )
  RETURNING id INTO v_payment_id;

  RETURN v_booking_result || jsonb_build_object(
    'payment_id', v_payment_id,
    'payment_reference', v_payment_ref,
    'payment_method', p_payment_method,
    'payment_status', v_payment_status,
    'amount', v_total_fare
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.process_demo_checkout(
  TEXT, TEXT, TEXT, TEXT[], TEXT, TEXT, TEXT, TEXT, TEXT, JSONB, BOOLEAN
) TO authenticated;

