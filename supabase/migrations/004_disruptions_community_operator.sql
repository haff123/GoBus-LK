-- GoBus LK 2.0 — Phases 12, 13 & 14: Disruptions, Community Reports, Operator Roles & Events
-- Additive migration. Execute in Supabase SQL Editor after 003_gps_tracking.sql.

-- 1. Operator Roles (database-backed, admin-managed)
CREATE TABLE IF NOT EXISTS public.operator_roles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'operator' CHECK (role IN ('operator', 'admin')),
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.operator_roles ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.operator_roles FROM anon, authenticated;
GRANT SELECT ON public.operator_roles TO authenticated;

DROP POLICY IF EXISTS "Read own operator role" ON public.operator_roles;
CREATE POLICY "Read own operator role" ON public.operator_roles
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

-- 2. Service Disruptions
CREATE TABLE IF NOT EXISTS public.service_disruptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id TEXT REFERENCES public.bus_trips(id) ON DELETE CASCADE,
  route_id TEXT REFERENCES public.routes(id) ON DELETE CASCADE,
  disruption_type TEXT NOT NULL CHECK (
    disruption_type IN (
      'Traffic delay',
      'Bus breakdown',
      'Road closure',
      'Service cancellation',
      'Overcrowding',
      'Other'
    )
  ),
  severity TEXT NOT NULL DEFAULT 'Medium' CHECK (severity IN ('Low', 'Medium', 'High')),
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Resolved', 'Expired')),
  description TEXT NOT NULL DEFAULT '' CHECK (char_length(description) <= 300),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '4 hours'),
  resolved_at TIMESTAMPTZ
);

ALTER TABLE public.service_disruptions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.service_disruptions FROM anon, authenticated;
GRANT SELECT ON public.service_disruptions TO anon, authenticated;
GRANT INSERT, UPDATE ON public.service_disruptions TO authenticated;

DROP POLICY IF EXISTS "Public read disruptions" ON public.service_disruptions;
CREATE POLICY "Public read disruptions" ON public.service_disruptions
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Operators or assigned drivers manage disruptions" ON public.service_disruptions;
CREATE POLICY "Operators or assigned drivers manage disruptions" ON public.service_disruptions
  FOR ALL TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.operator_roles op WHERE op.user_id = auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.bus_trips bt
      JOIN public.driver_assignments da ON da.bus_id = bt.bus_id
      WHERE bt.id = service_disruptions.trip_id AND da.driver_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.operator_roles op WHERE op.user_id = auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.bus_trips bt
      JOIN public.driver_assignments da ON da.bus_id = bt.bus_id
      WHERE bt.id = service_disruptions.trip_id AND da.driver_id = auth.uid()
    )
  );

-- 3. Community Reports (reporter_id kept private)
CREATE TABLE IF NOT EXISTS public.community_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  trip_id TEXT REFERENCES public.bus_trips(id) ON DELETE CASCADE,
  stop_id TEXT REFERENCES public.stops(id) ON DELETE CASCADE,
  report_type TEXT NOT NULL CHECK (
    report_type IN (
      'Bus has arrived',
      'Bus is delayed',
      'Seats available',
      'Bus is overcrowded',
      'Bus breakdown',
      'Road disruption',
      'Incorrect information'
    )
  ),
  description TEXT NOT NULL DEFAULT '' CHECK (char_length(description) <= 240),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '2 hours'),
  verification_status TEXT NOT NULL DEFAULT 'Unconfirmed' CHECK (
    verification_status IN ('Unconfirmed', 'Community corroborated', 'Driver confirmed', 'Resolved', 'Expired')
  )
);

ALTER TABLE public.community_reports ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.community_reports FROM anon, authenticated;
GRANT INSERT ON public.community_reports TO authenticated;
GRANT UPDATE (verification_status) ON public.community_reports TO authenticated;

-- Public-safe view excluding reporter_id
CREATE OR REPLACE VIEW public.public_community_reports AS
SELECT id, trip_id, stop_id, report_type, description, created_at, expires_at, verification_status
FROM public.community_reports
WHERE expires_at > NOW() OR verification_status = 'Resolved';

GRANT SELECT ON public.public_community_reports TO anon, authenticated;

DROP POLICY IF EXISTS "Authenticated users submit own community reports" ON public.community_reports;
CREATE POLICY "Authenticated users submit own community reports" ON public.community_reports
  FOR INSERT TO authenticated
  WITH CHECK (reporter_id = auth.uid());

DROP POLICY IF EXISTS "Operators or drivers verify community reports" ON public.community_reports;
CREATE POLICY "Operators or drivers verify community reports" ON public.community_reports
  FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.operator_roles op WHERE op.user_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.operator_roles op WHERE op.user_id = auth.uid())
  );

-- 4. Operational Events for Operator Analytics (no raw GPS history)
CREATE TABLE IF NOT EXISTS public.operational_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type TEXT NOT NULL CHECK (
    event_type IN (
      'Trip started',
      'Trip completed',
      'Trip cancelled',
      'Delay updated',
      'Crowd level updated',
      'Disruption reported',
      'Disruption resolved'
    )
  ),
  trip_id TEXT REFERENCES public.bus_trips(id) ON DELETE CASCADE,
  route_id TEXT REFERENCES public.routes(id) ON DELETE CASCADE,
  delay_minutes INTEGER CHECK (delay_minutes IS NULL OR (delay_minutes >= 0 AND delay_minutes <= 180)),
  crowd_level TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.operational_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.operational_events FROM anon, authenticated;
GRANT SELECT ON public.operational_events TO authenticated;

DROP POLICY IF EXISTS "Operators read operational events" ON public.operational_events;
CREATE POLICY "Operators read operational events" ON public.operational_events
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.operator_roles op WHERE op.user_id = auth.uid()));

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'service_disruptions'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.service_disruptions;
  END IF;
END
$$;

