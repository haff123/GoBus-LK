-- GoBus LK — Phase 16.1: Safe Additive Smart Booking Demonstration Seed
-- Execute in Supabase SQL Editor AFTER migrations 001 through 005 and seed.sql.
-- Safe & Idempotent: Preserves existing bookings and active trips via ON CONFLICT DO NOTHING.

-- 1. Optional additive metadata columns on buses & bus_trips for rich booking cards
ALTER TABLE public.buses
  ADD COLUMN IF NOT EXISTS operator_name TEXT DEFAULT 'GoBus Demo Partner (Fictional)',
  ADD COLUMN IF NOT EXISTS amenities TEXT[] DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS image_url TEXT,
  ADD COLUMN IF NOT EXISTS seat_capacity INTEGER DEFAULT 32;

ALTER TABLE public.bus_trips
  ADD COLUMN IF NOT EXISTS booking_opens_at TIMESTAMPTZ DEFAULT (NOW() - INTERVAL '1 day'),
  ADD COLUMN IF NOT EXISTS booking_closes_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS payment_method TEXT DEFAULT 'Pay on Boarding',
  ADD COLUMN IF NOT EXISTS cancellation_policy TEXT DEFAULT 'Free cancellation before scheduled departure.';

-- 1b. Add clearly-labelled demonstration routes for Express & Shuttle services
INSERT INTO public.routes (id, name, origin_stop_id, destination_stop_id, route_variant, is_demo) VALUES
  ('route-kalm-akka-express', 'Kalmunai — Akkaraipattu (Express Demo)', 'kalmunai', 'akkaraipattu', 'Express', TRUE),
  ('route-kalm-oluvil-shuttle', 'Kalmunai — Oluvil (Shuttle Demo)', 'kalmunai', 'oluvil', 'Shuttle', TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.route_stops (route_id, stop_id, stop_order, duration_to_next_min, fare_to_next_lkr) VALUES
  ('route-kalm-akka-express', 'kalmunai', 0, 5, 20),
  ('route-kalm-akka-express', 'sainthamaruthu', 1, 5, 15),
  ('route-kalm-akka-express', 'karaitivu', 2, 5, 15),
  ('route-kalm-akka-express', 'nintavur', 3, 5, 15),
  ('route-kalm-akka-express', 'oluvil', 4, 7, 15),
  ('route-kalm-akka-express', 'addalaichenai', 5, 8, 20),
  ('route-kalm-akka-express', 'akkaraipattu', 6, 0, 0),
  ('route-kalm-oluvil-shuttle', 'kalmunai', 0, 5, 15),
  ('route-kalm-oluvil-shuttle', 'sainthamaruthu', 1, 5, 15),
  ('route-kalm-oluvil-shuttle', 'karaitivu', 2, 5, 20),
  ('route-kalm-oluvil-shuttle', 'nintavur', 3, 5, 20),
  ('route-kalm-oluvil-shuttle', 'oluvil', 4, 0, 0)
ON CONFLICT (route_id, stop_order) DO NOTHING;

-- 2. Create 30, 32, 36, and 40 seat layouts
INSERT INTO public.seat_layouts (id, name, total_seats, row_count, layout_type) VALUES
  ('layout-30-standard', 'Standard 30-Seat (2x2)', 30, 8, '2x2'),
  ('layout-32-standard', 'Standard 32-Seat (2x2)', 32, 8, '2x2'),
  ('layout-36-standard', 'Semi Luxury 36-Seat (2x2)', 36, 9, '2x2'),
  ('layout-40-standard', 'Standard 40-Seat (2x2)', 40, 10, '2x2')
ON CONFLICT (id) DO NOTHING;

-- 3. Generate individual seat records for each layout
INSERT INTO public.bus_seats (id, layout_id, seat_number, row_number, col_number, seat_category, is_reservable, is_accessible)
SELECT
  l.id || '-s' || gs.n,
  l.id,
  gs.n::TEXT,
  ((gs.n - 1) / 4) + 1,
  ((gs.n - 1) % 4) + 1,
  CASE WHEN ((gs.n - 1) % 4) IN (0, 3) THEN 'Window' ELSE 'Aisle' END,
  TRUE,
  FALSE
FROM public.seat_layouts l
CROSS JOIN LATERAL generate_series(1, l.total_seats) AS gs(n)
WHERE l.id IN ('layout-30-standard', 'layout-32-standard', 'layout-36-standard', 'layout-40-standard')
ON CONFLICT (id) DO NOTHING;

-- 4. Insert 10 Sample Bookable Demonstration Buses
INSERT INTO public.buses (id, registration_number, name, bus_type, operator_name, amenities, image_url, seat_capacity) VALUES
  ('bus-demo-a', 'EP-4582', 'Express Bus A', 'Express', 'Eastern Demo Transit (Fictional)', ARRAY['Air Conditioning', 'Comfortable Seating', 'USB Charging'], '/images/buses/bus-express.svg', 32),
  ('bus-demo-b', 'EP-2190', 'Local Bus B', 'Normal', 'Kalmunai Community Lines (Fictional)', ARRAY['Comfortable Seating', 'Luggage Space'], '/images/buses/bus-normal.svg', 40),
  ('bus-book-eastern-express', 'EP-5104', 'Eastern Express', 'Express', 'Ampara Express Co. (Fictional)', ARRAY['Air Conditioning', 'Comfortable Seating', 'Luggage Space'], '/images/buses/bus-express.svg', 40),
  ('bus-book-lanka-super', 'WP-9012', 'Lanka Super Express', 'Luxury', 'Lanka Royal Coaches (Fictional)', ARRAY['Air Conditioning', 'Comfortable Seating', 'Luggage Space', 'USB Charging', 'Wi-Fi'], '/images/buses/bus-luxury.svg', 32),
  ('bus-book-city-rider', 'EP-3318', 'City Rider', 'Normal', 'Valley Metro Demo (Fictional)', ARRAY['Comfortable Seating', 'Luggage Space'], '/images/buses/bus-normal.svg', 40),
  ('bus-book-coastal-express', 'EP-6409', 'Coastal Express', 'Express', 'East Coast Mobility (Fictional)', ARRAY['Air Conditioning', 'Comfortable Seating', 'Luggage Space', 'USB Charging'], '/images/buses/bus-express.svg', 40),
  ('bus-book-oluvil-shuttle', 'EP-2845', 'Oluvil Shuttle', 'Normal', 'Campus Connect Demo (Fictional)', ARRAY['Comfortable Seating'], '/images/buses/bus-normal.svg', 30),
  ('bus-book-eastern-comfort', 'NC-4821', 'Eastern Comfort', 'Semi Luxury', 'Sunrise Coaches (Fictional)', ARRAY['Air Conditioning', 'Comfortable Seating', 'Luggage Space', 'USB Charging'], '/images/buses/bus-semi-luxury.svg', 36),
  ('bus-book-student-express', 'EP-7703', 'Student Express', 'Express', 'SEUSL Transit Demo (Fictional)', ARRAY['Comfortable Seating', 'USB Charging', 'Wi-Fi'], '/images/buses/bus-express.svg', 32),
  ('bus-book-green-line', 'EP-8195', 'Green Line Express', 'Express', 'Green Line Lanka (Fictional)', ARRAY['Air Conditioning', 'Comfortable Seating', 'Luggage Space', 'USB Charging'], '/images/buses/bus-express.svg', 40)
ON CONFLICT (id) DO UPDATE SET
  operator_name = EXCLUDED.operator_name,
  amenities = EXCLUDED.amenities,
  image_url = EXCLUDED.image_url,
  seat_capacity = EXCLUDED.seat_capacity;

-- 5. Ensure existing Express Bus A and Local Bus B trips have future schedules ONLY if they have zero active bookings
UPDATE public.bus_trips t
SET
  booking_enabled = TRUE,
  seat_layout_id = CASE WHEN t.id = 'bus-demo-b' THEN 'layout-40-standard' ELSE 'layout-32-standard' END,
  booking_opens_at = NOW() - INTERVAL '1 day',
  booking_closes_at = CASE WHEN t.id = 'bus-demo-b' THEN NOW() + INTERVAL '2 hours' ELSE NOW() + INTERVAL '90 minutes' END,
  scheduled_start_at = CASE WHEN t.id = 'bus-demo-b' THEN NOW() + INTERVAL '2 hours' ELSE NOW() + INTERVAL '90 minutes' END,
  status = 'Scheduled'
WHERE t.id IN ('bus-demo-a', 'bus-demo-b')
  AND NOT EXISTS (
    SELECT 1 FROM public.bookings b WHERE b.trip_id = t.id AND b.booking_status IN ('Confirmed', 'Boarded')
  );

-- 6. Insert future bookable trips for the 10 sample buses (Morning, Afternoon, Evening slots)
INSERT INTO public.bus_trips (
  id, bus_id, route_id, scheduled_start_at, stop_offsets, fare_multiplier,
  current_stop_index, delay_minutes, delay_reason, crowd_level, status, is_demo,
  booking_enabled, seat_layout_id, is_operator_approved, booking_cutoff_minutes,
  booking_opens_at, booking_closes_at, payment_method
) VALUES
  ('bus-demo-a', 'bus-demo-a', 'route-kalm-akka', NOW() + INTERVAL '90 minutes', ARRAY[0,6,12,19,25,32,40], 1.3333, 0, 0, '', 'Low', 'Scheduled', TRUE, TRUE, 'layout-32-standard', FALSE, 5, NOW() - INTERVAL '1 day', NOW() + INTERVAL '85 minutes', 'Pay on Boarding'),
  ('bus-demo-b', 'bus-demo-b', 'route-kalm-akka', NOW() + INTERVAL '2 hours', ARRAY[0,5,10,15,20,27,35], 1.0000, 0, 0, '', 'Medium', 'Scheduled', TRUE, TRUE, 'layout-40-standard', FALSE, 5, NOW() - INTERVAL '1 day', NOW() + INTERVAL '115 minutes', 'Pay on Boarding'),
  ('bus-book-eastern-express', 'bus-book-eastern-express', 'route-kalm-akka-express', NOW() + INTERVAL '3 hours', ARRAY[0,5,10,15,20,27,35], 1.0000, 0, 0, '', 'Low', 'Scheduled', TRUE, TRUE, 'layout-40-standard', FALSE, 5, NOW() - INTERVAL '1 day', NOW() + INTERVAL '175 minutes', 'Pay on Boarding'),
  ('bus-book-lanka-super', 'bus-book-lanka-super', 'route-batti-akka', NOW() + INTERVAL '5 hours', ARRAY[0,11,31,48,54,59,64,70,77,85], 0.8065, 0, 0, '', 'Low', 'Scheduled', TRUE, TRUE, 'layout-32-standard', FALSE, 5, NOW() - INTERVAL '1 day', NOW() + INTERVAL '295 minutes', 'Pay on Boarding'),
  ('bus-book-city-rider', 'bus-book-city-rider', 'route-samm-kalm', NOW() + INTERVAL '4 hours', ARRAY[0,10,15,21], 0.8000, 0, 0, '', 'Low', 'Scheduled', TRUE, TRUE, 'layout-40-standard', FALSE, 5, NOW() - INTERVAL '1 day', NOW() + INTERVAL '235 minutes', 'Pay on Boarding'),
  ('bus-book-coastal-express', 'bus-book-coastal-express', 'route-batti-akka', NOW() + INTERVAL '6 hours', ARRAY[0,12,34,52,58,63,69,75,82,90], 0.8571, 0, 0, '', 'Medium', 'Scheduled', TRUE, TRUE, 'layout-40-standard', FALSE, 5, NOW() - INTERVAL '1 day', NOW() + INTERVAL '355 minutes', 'Pay on Boarding'),
  ('bus-book-oluvil-shuttle', 'bus-book-oluvil-shuttle', 'route-kalm-oluvil-shuttle', NOW() + INTERVAL '8 hours', ARRAY[0,5,10,15,20], 1.0000, 0, 0, '', 'Low', 'Scheduled', TRUE, TRUE, 'layout-30-standard', FALSE, 5, NOW() - INTERVAL '1 day', NOW() + INTERVAL '475 minutes', 'Pay on Boarding'),
  ('bus-book-eastern-comfort', 'bus-book-eastern-comfort', 'route-akka-batti', NOW() + INTERVAL '20 hours', ARRAY[0,8,15,21,27,32,38,56,78,90], 0.7097, 0, 0, '', 'Low', 'Scheduled', TRUE, TRUE, 'layout-36-standard', FALSE, 5, NOW() - INTERVAL '1 day', NOW() + INTERVAL '1195 minutes', 'Pay on Boarding'),
  ('bus-book-student-express', 'bus-book-student-express', 'route-samm-kalm', NOW() + INTERVAL '7 hours', ARRAY[0,10,15,21], 1.0667, 0, 0, '', 'Low', 'Scheduled', TRUE, TRUE, 'layout-32-standard', FALSE, 5, NOW() - INTERVAL '1 day', NOW() + INTERVAL '415 minutes', 'Pay on Boarding'),
  ('bus-book-green-line', 'bus-book-green-line', 'route-akka-kalm', NOW() + INTERVAL '26 hours', ARRAY[0,8,15,20,25,30,35], 0.8696, 0, 0, '', 'Low', 'Scheduled', TRUE, TRUE, 'layout-40-standard', FALSE, 5, NOW() - INTERVAL '1 day', NOW() + INTERVAL '1555 minutes', 'Pay on Boarding')
ON CONFLICT (id) DO NOTHING;

