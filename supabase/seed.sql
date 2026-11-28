-- GoBus LK 2.0 — Demonstration Transportation Seed Data
-- Safe to run on a new Supabase project. Uses ON CONFLICT DO NOTHING to preserve live data.

INSERT INTO public.stops (id, name, latitude, longitude, is_approximate) VALUES
  ('batticaloa', 'Batticaloa', 7.7170, 81.7000, TRUE),
  ('kattankudy', 'Kattankudy', 7.6760, 81.7270, TRUE),
  ('kaluwanchikudy', 'Kaluwanchikudy', 7.5190, 81.7910, TRUE),
  ('kalmunai', 'Kalmunai', 7.4167, 81.8167, TRUE),
  ('sainthamaruthu', 'Sainthamaruthu', 7.3950, 81.8320, TRUE),
  ('karaitivu', 'Karaitivu', 7.3670, 81.8370, TRUE),
  ('sammanthurai', 'Sammanthurai', 7.3650, 81.7970, TRUE),
  ('nintavur', 'Nintavur', 7.3380, 81.8420, TRUE),
  ('oluvil', 'Oluvil', 7.2980, 81.8480, TRUE),
  ('addalaichenai', 'Addalaichenai', 7.2650, 81.8490, TRUE),
  ('akkaraipattu', 'Akkaraipattu', 7.2167, 81.8500, TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.routes (id, name, origin_stop_id, destination_stop_id, route_variant, is_demo) VALUES
  ('route-batti-akka', 'Batticaloa — Akkaraipattu (Coastal)', 'batticaloa', 'akkaraipattu', 'Coastal', TRUE),
  ('route-akka-batti', 'Akkaraipattu — Batticaloa (Coastal)', 'akkaraipattu', 'batticaloa', 'Coastal', TRUE),
  ('route-kalm-akka', 'Kalmunai — Akkaraipattu', 'kalmunai', 'akkaraipattu', 'Standard', TRUE),
  ('route-akka-kalm', 'Akkaraipattu — Kalmunai', 'akkaraipattu', 'kalmunai', 'Standard', TRUE),
  ('route-kalm-samm', 'Kalmunai — Sammanthurai', 'kalmunai', 'sammanthurai', 'Standard', TRUE),
  ('route-samm-kalm', 'Sammanthurai — Kalmunai', 'sammanthurai', 'kalmunai', 'Standard', TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.route_stops (route_id, stop_id, stop_order, duration_to_next_min, fare_to_next_lkr) VALUES
  -- route-batti-akka
  ('route-batti-akka', 'batticaloa', 0, 12, 40),
  ('route-batti-akka', 'kattankudy', 1, 22, 75),
  ('route-batti-akka', 'kaluwanchikudy', 2, 18, 60),
  ('route-batti-akka', 'kalmunai', 3, 6, 20),
  ('route-batti-akka', 'sainthamaruthu', 4, 5, 20),
  ('route-batti-akka', 'karaitivu', 5, 6, 20),
  ('route-batti-akka', 'nintavur', 6, 6, 20),
  ('route-batti-akka', 'oluvil', 7, 7, 25),
  ('route-batti-akka', 'addalaichenai', 8, 8, 30),
  ('route-batti-akka', 'akkaraipattu', 9, 0, 0),
  -- route-akka-batti
  ('route-akka-batti', 'akkaraipattu', 0, 8, 30),
  ('route-akka-batti', 'addalaichenai', 1, 7, 25),
  ('route-akka-batti', 'oluvil', 2, 6, 20),
  ('route-akka-batti', 'nintavur', 3, 6, 20),
  ('route-akka-batti', 'karaitivu', 4, 5, 20),
  ('route-akka-batti', 'sainthamaruthu', 5, 6, 20),
  ('route-akka-batti', 'kalmunai', 6, 18, 60),
  ('route-akka-batti', 'kaluwanchikudy', 7, 22, 75),
  ('route-akka-batti', 'kattankudy', 8, 12, 40),
  ('route-akka-batti', 'batticaloa', 9, 0, 0),
  -- route-kalm-akka (Kalmunai -> Oluvil = 20 min base, LKR 60 base)
  ('route-kalm-akka', 'kalmunai', 0, 5, 15),
  ('route-kalm-akka', 'sainthamaruthu', 1, 5, 15),
  ('route-kalm-akka', 'karaitivu', 2, 5, 15),
  ('route-kalm-akka', 'nintavur', 3, 5, 15),
  ('route-kalm-akka', 'oluvil', 4, 7, 25),
  ('route-kalm-akka', 'addalaichenai', 5, 8, 30),
  ('route-kalm-akka', 'akkaraipattu', 6, 0, 0),
  -- route-akka-kalm
  ('route-akka-kalm', 'akkaraipattu', 0, 8, 30),
  ('route-akka-kalm', 'addalaichenai', 1, 7, 25),
  ('route-akka-kalm', 'oluvil', 2, 5, 15),
  ('route-akka-kalm', 'nintavur', 3, 5, 15),
  ('route-akka-kalm', 'karaitivu', 4, 5, 15),
  ('route-akka-kalm', 'sainthamaruthu', 5, 5, 15),
  ('route-akka-kalm', 'kalmunai', 6, 0, 0),
  -- route-kalm-samm
  ('route-kalm-samm', 'kalmunai', 0, 6, 20),
  ('route-kalm-samm', 'sainthamaruthu', 1, 5, 20),
  ('route-kalm-samm', 'karaitivu', 2, 10, 35),
  ('route-kalm-samm', 'sammanthurai', 3, 0, 0),
  -- route-samm-kalm
  ('route-samm-kalm', 'sammanthurai', 0, 10, 35),
  ('route-samm-kalm', 'karaitivu', 1, 5, 20),
  ('route-samm-kalm', 'sainthamaruthu', 2, 6, 20),
  ('route-samm-kalm', 'kalmunai', 3, 0, 0)
ON CONFLICT (route_id, stop_order) DO NOTHING;

INSERT INTO public.buses (id, registration_number, name, bus_type) VALUES
  ('bus-demo-a', 'EP-4582', 'Express Bus A', 'Express'),
  ('bus-demo-b', 'EP-2190', 'Local Bus B', 'Local'),
  ('bus-batti-akka-1', 'NC-7714', 'Eastern Express 98', 'Express'),
  ('bus-batti-akka-2', 'EP-6021', 'Coastal Local 98', 'Local'),
  ('bus-akka-batti-1', 'EP-8831', 'SLTB Highway 98', 'Express'),
  ('bus-akka-batti-2', 'NC-5509', 'Lagoon Rider 98', 'Local'),
  ('bus-akka-kalm-1', 'EP-1944', 'SEUSL Campus Shuttle', 'Express'),
  ('bus-akka-kalm-2', 'EP-3410', 'Southern Link 312', 'Local'),
  ('bus-kalm-samm-1', 'EP-7422', 'Sammanthurai Express', 'Express'),
  ('bus-samm-kalm-1', 'EP-7429', 'Valley Local 214', 'Local')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.bus_trips (
  id, bus_id, route_id, scheduled_start_at, stop_offsets, fare_multiplier,
  current_stop_index, delay_minutes, delay_reason, crowd_level, status, is_demo
) VALUES
  ('bus-demo-a', 'bus-demo-a', 'route-kalm-akka', NOW() + INTERVAL '5 minutes', ARRAY[0,6,12,19,25,32,40], 1.3333, 0, 0, '', 'Low', 'Scheduled', TRUE),
  ('bus-demo-b', 'bus-demo-b', 'route-kalm-akka', NOW() + INTERVAL '15 minutes', ARRAY[0,5,10,15,20,27,35], 1.0000, 0, 0, '', 'Medium', 'Scheduled', TRUE),
  ('bus-batti-akka-1', 'bus-batti-akka-1', 'route-batti-akka', NOW() - INTERVAL '4 minutes', ARRAY[0,12,34,52,58,63,69,75,82,90], 1.2500, 1, 0, '', 'Low', 'Active', TRUE),
  ('bus-batti-akka-2', 'bus-batti-akka-2', 'route-batti-akka', NOW() + INTERVAL '10 minutes', ARRAY[0,12,34,52,58,63,69,75,82,90], 1.0000, 0, 5, 'Traffic', 'Medium', 'Scheduled', TRUE),
  ('bus-akka-batti-1', 'bus-akka-batti-1', 'route-akka-batti', NOW() - INTERVAL '2 minutes', ARRAY[0,8,15,21,27,32,38,56,78,90], 1.1500, 1, 0, '', 'Low', 'Active', TRUE),
  ('bus-akka-batti-2', 'bus-akka-batti-2', 'route-akka-batti', NOW() + INTERVAL '18 minutes', ARRAY[0,8,15,21,27,32,38,56,78,90], 1.0000, 0, 0, '', 'Full', 'Scheduled', TRUE),
  ('bus-akka-kalm-1', 'bus-akka-kalm-1', 'route-akka-kalm', NOW() - INTERVAL '1 minute', ARRAY[0,8,15,20,25,30,35], 1.0000, 1, 0, '', 'Medium', 'Active', TRUE),
  ('bus-akka-kalm-2', 'bus-akka-kalm-2', 'route-akka-kalm', NOW() + INTERVAL '12 minutes', ARRAY[0,8,15,20,25,30,35], 1.0000, 0, 10, 'Road work', 'Low', 'Scheduled', TRUE),
  ('bus-kalm-samm-1', 'bus-kalm-samm-1', 'route-kalm-samm', NOW() + INTERVAL '7 minutes', ARRAY[0,6,11,21], 1.1000, 0, 0, '', 'Low', 'Scheduled', TRUE),
  ('bus-samm-kalm-1', 'bus-samm-kalm-1', 'route-samm-kalm', NOW() + INTERVAL '9 minutes', ARRAY[0,10,15,21], 1.0000, 0, 0, '', 'Medium', 'Scheduled', TRUE)
ON CONFLICT (id) DO NOTHING;

