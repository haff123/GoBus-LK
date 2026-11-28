-- GoBus LK 2.0 — Administrator-Only Cloud Demonstration Reset
-- Execute ONLY in Supabase SQL Editor (trusted administrator context).
-- Preserves driver_assignments, auth.users, and non-demo records.

BEGIN;

SET LOCAL gobus.admin_reset = 'true';

UPDATE public.bus_trips SET
  scheduled_start_at = CASE id
    WHEN 'bus-demo-a' THEN NOW() + INTERVAL '5 minutes'
    WHEN 'bus-demo-b' THEN NOW() + INTERVAL '15 minutes'
    WHEN 'bus-batti-akka-1' THEN NOW() - INTERVAL '4 minutes'
    WHEN 'bus-batti-akka-2' THEN NOW() + INTERVAL '10 minutes'
    WHEN 'bus-akka-batti-1' THEN NOW() - INTERVAL '2 minutes'
    WHEN 'bus-akka-batti-2' THEN NOW() + INTERVAL '18 minutes'
    WHEN 'bus-akka-kalm-1' THEN NOW() - INTERVAL '1 minute'
    WHEN 'bus-akka-kalm-2' THEN NOW() + INTERVAL '12 minutes'
    WHEN 'bus-kalm-samm-1' THEN NOW() + INTERVAL '7 minutes'
    WHEN 'bus-samm-kalm-1' THEN NOW() + INTERVAL '9 minutes'
    ELSE scheduled_start_at
  END,
  current_stop_index = CASE id
    WHEN 'bus-batti-akka-1' THEN 1
    WHEN 'bus-akka-batti-1' THEN 1
    WHEN 'bus-akka-kalm-1' THEN 1
    ELSE 0
  END,
  delay_minutes = CASE id
    WHEN 'bus-batti-akka-2' THEN 5
    WHEN 'bus-akka-kalm-2' THEN 10
    ELSE 0
  END,
  delay_reason = CASE id
    WHEN 'bus-batti-akka-2' THEN 'Traffic'
    WHEN 'bus-akka-kalm-2' THEN 'Road work'
    ELSE ''
  END,
  crowd_level = CASE id
    WHEN 'bus-demo-b' THEN 'Medium'
    WHEN 'bus-batti-akka-2' THEN 'Medium'
    WHEN 'bus-akka-batti-2' THEN 'Full'
    WHEN 'bus-akka-kalm-1' THEN 'Medium'
    WHEN 'bus-samm-kalm-1' THEN 'Medium'
    ELSE 'Low'
  END,
  status = CASE id
    WHEN 'bus-batti-akka-1' THEN 'Active'
    WHEN 'bus-akka-batti-1' THEN 'Active'
    WHEN 'bus-akka-kalm-1' THEN 'Active'
    ELSE 'Scheduled'
  END
WHERE is_demo = TRUE;

COMMIT;

