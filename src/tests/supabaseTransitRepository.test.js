import { describe, expect, it, vi } from 'vitest';
import { getSupabaseConfig, getTransitMode } from '../lib/supabase';
import {
  loadCloudOfflineCache,
  loadCloudSnapshot,
  mapDbTripToBus,
  saveCloudOfflineCache,
  updateCloudTrip,
} from '../services/supabaseTransitRepository';

const FIXED_ISO = '2026-11-28T07:20:00+05:30';

describe('Supabase Transit Repository (Mocked Unit Tests)', () => {
  it('handles missing Supabase config and local/cloud mode detection safely', () => {
    expect(getTransitMode({})).toBe('local');
    expect(getTransitMode({ VITE_TRANSIT_MODE: 'cloud' })).toBe('cloud');

    const missing = getSupabaseConfig({});
    expect(missing.isConfigured).toBe(false);

    const valid = getSupabaseConfig({
      VITE_SUPABASE_URL: 'https://demo-project.supabase.co',
      VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_demo_key_1234567890',
    });
    expect(valid.isConfigured).toBe(true);
  });

  it('maps PostgreSQL snake_case bus_trips rows to application records and rejects invalid rows', () => {
    const busMetaMap = {
      'bus-demo-a': {
        id: 'bus-demo-a',
        registration_number: 'EP-4582',
        name: 'Express Bus A',
        bus_type: 'Express',
      },
    };

    const mapped = mapDbTripToBus(
      {
        id: 'bus-demo-a',
        bus_id: 'bus-demo-a',
        route_id: 'route-kalm-akka',
        scheduled_start_at: FIXED_ISO,
        stop_offsets: [0, 6, 12, 19, 25, 32, 40],
        fare_multiplier: 1.3333,
        current_stop_index: 0,
        delay_minutes: 20,
        delay_reason: 'Traffic',
        crowd_level: 'Low',
        status: 'Active',
        updated_at: FIXED_ISO,
        revision: 3,
        is_demo: true,
      },
      busMetaMap
    );

    expect(mapped).not.toBeNull();
    expect(mapped.busId).toBe('bus-demo-a');
    expect(mapped.registrationNumber).toBe('EP-4582');
    expect(mapped.delayMinutes).toBe(20);
    expect(mapped.revision).toBe(3);

    // Invalid route_id or delay_minutes rejected
    expect(
      mapDbTripToBus(
        {
          id: 'bad-trip',
          bus_id: 'bus-demo-a',
          route_id: 'nonexistent-route',
          scheduled_start_at: FIXED_ISO,
          stop_offsets: [0],
          current_stop_index: 0,
          delay_minutes: 0,
          crowd_level: 'Low',
          status: 'Scheduled',
        },
        busMetaMap
      )
    ).toBeNull();
  });

  it('loads cloud snapshot, caches offline read-only snapshot, and handles network failures', async () => {
    const mockSupabase = {
      from: vi.fn((table) => {
        if (table === 'buses') {
          return {
            select: () =>
              Promise.resolve({
                data: [
                  {
                    id: 'bus-demo-a',
                    registration_number: 'EP-4582',
                    name: 'Express Bus A',
                    bus_type: 'Express',
                  },
                ],
                error: null,
              }),
          };
        }
        return {
          select: () => ({
            order: () =>
              Promise.resolve({
                data: [
                  {
                    id: 'bus-demo-a',
                    bus_id: 'bus-demo-a',
                    route_id: 'route-kalm-akka',
                    scheduled_start_at: FIXED_ISO,
                    stop_offsets: [0, 6, 12, 19, 25, 32, 40],
                    fare_multiplier: 1.3333,
                    current_stop_index: 0,
                    delay_minutes: 0,
                    crowd_level: 'Low',
                    status: 'Scheduled',
                    updated_at: FIXED_ISO,
                    revision: 1,
                  },
                ],
                error: null,
              }),
          }),
        };
      }),
    };

    const snap = await loadCloudSnapshot(mockSupabase);
    expect(snap.ok).toBe(true);
    expect(snap.buses.length).toBe(1);

    // Offline cache round-trip
    const memStorage = (() => {
      const store = {};
      return {
        getItem: (k) => store[k] || null,
        setItem: (k, v) => {
          store[k] = v;
        },
      };
    })();
    expect(saveCloudOfflineCache(snap.buses, memStorage)).toBe(true);
    const cached = loadCloudOfflineCache(memStorage);
    expect(cached.buses[0].id).toBe('bus-demo-a');

    // Network failure
    const failingSupabase = {
      from: (table) => ({
        select: () =>
          table === 'buses'
            ? Promise.reject(new Error('Network down'))
            : { order: () => Promise.resolve({ data: [], error: null }) },
      }),
    };
    const failSnap = await loadCloudSnapshot(failingSupabase);
    expect(failSnap.ok).toBe(false);
  });

  it('handles authorized updates, unauthorized rejections, and revision conflicts via RPC', async () => {
    const okSupabase = {
      rpc: vi.fn().mockResolvedValue({
        data: {
          id: 'bus-demo-a',
          bus_id: 'bus-demo-a',
          route_id: 'route-kalm-akka',
          scheduled_start_at: FIXED_ISO,
          stop_offsets: [0, 6, 12, 19, 25, 32, 40],
          fare_multiplier: 1.3333,
          current_stop_index: 0,
          delay_minutes: 20,
          delay_reason: 'Traffic',
          crowd_level: 'Low',
          status: 'Active',
          updated_at: FIXED_ISO,
          revision: 2,
        },
        error: null,
      }),
    };

    const okRes = await updateCloudTrip(okSupabase, {
      tripId: 'bus-demo-a',
      expectedRevision: 1,
      patch: { delayMinutes: 20, delayReason: 'Traffic', status: 'Active' },
      busMetaMap: {
        'bus-demo-a': {
          registration_number: 'EP-4582',
          name: 'Express Bus A',
          bus_type: 'Express',
        },
      },
    });
    expect(okRes.ok).toBe(true);
    expect(okRes.bus.revision).toBe(2);

    const conflictSupabase = {
      rpc: vi.fn().mockResolvedValue({
        data: null,
        error: { message: 'REVISION_CONFLICT: Bus trip bus-demo-a was updated.' },
      }),
    };
    const conflictRes = await updateCloudTrip(conflictSupabase, {
      tripId: 'bus-demo-a',
      expectedRevision: 1,
      patch: { delayMinutes: 10 },
    });
    expect(conflictRes.ok).toBe(false);
    expect(conflictRes.conflict).toBe(true);

    const unauthSupabase = {
      rpc: vi.fn().mockResolvedValue({
        data: null,
        error: { message: 'Not authorized to update bus trip bus-demo-a' },
      }),
    };
    const unauthRes = await updateCloudTrip(unauthSupabase, {
      tripId: 'bus-demo-a',
      expectedRevision: 1,
      patch: { delayMinutes: 10 },
    });
    expect(unauthRes.ok).toBe(false);
    expect(unauthRes.conflict).toBe(false);
  });
});
