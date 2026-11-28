import { describe, expect, it, vi } from 'vitest';
import {
  loadPublicLocations,
  mapDbLocationToApp,
  publishLocation,
  startSharingSession,
  stopSharingSession,
  subscribeToPublicLocations,
} from '../services/gpsRepository';

const NOW_ISO = '2026-11-28T07:20:00+05:30';

describe('Supabase GPS Repository (Mocked Integration Tests)', () => {
  it('starts, publishes, and stops GPS sharing sessions via RPC and handles errors', async () => {
    const okSupabase = {
      rpc: vi.fn(async (fn) => {
        if (fn === 'start_trip_location_sharing') {
          return {
            data: [{ session_id: 'sess-123', trip_id: 'bus-demo-a', expires_at: NOW_ISO }],
            error: null,
          };
        }
        if (fn === 'publish_trip_location') {
          return {
            data: {
              trip_id: 'bus-demo-a',
              latitude: 7.4167,
              longitude: 81.8167,
              accuracy_meters: 18,
              sharing_active: true,
              received_at: NOW_ISO,
              expires_at: '2026-11-28T07:21:30+05:30',
              location_source: 'browser_geolocation',
              revision: 2,
            },
            error: null,
          };
        }
        return {
          data: {
            trip_id: 'bus-demo-a',
            latitude: null,
            longitude: null,
            sharing_active: false,
            location_source: 'none',
            revision: 3,
          },
          error: null,
        };
      }),
    };

    const startRes = await startSharingSession(okSupabase, 'bus-demo-a');
    expect(startRes.ok).toBe(true);
    expect(startRes.sessionId).toBe('sess-123');

    const pubRes = await publishLocation(okSupabase, {
      tripId: 'bus-demo-a',
      sessionId: 'sess-123',
      reading: {
        latitude: 7.4167,
        longitude: 81.8167,
        accuracyMeters: 18,
        capturedAt: Date.parse(NOW_ISO),
      },
    });
    expect(pubRes.ok).toBe(true);
    expect(pubRes.location.sharingActive).toBe(true);
    expect(pubRes.location.revision).toBe(2);

    const stopRes = await stopSharingSession(okSupabase, {
      tripId: 'bus-demo-a',
      sessionId: 'sess-123',
    });
    expect(stopRes.ok).toBe(true);
    expect(stopRes.location.sharingActive).toBe(false);
    expect(stopRes.location.latitude).toBeNull();
  });

  it('detects expired sessions and rate limits from RPC errors', async () => {
    const expiredSupabase = {
      rpc: vi.fn().mockResolvedValue({
        data: null,
        error: { message: 'GPS_SESSION_EXPIRED: Sharing session is expired' },
      }),
    };
    const expRes = await publishLocation(expiredSupabase, {
      tripId: 'bus-demo-a',
      sessionId: 'old',
      reading: { latitude: 7.4, longitude: 81.8, accuracyMeters: 10, capturedAt: Date.now() },
    });
    expect(expRes.ok).toBe(false);
    expect(expRes.expired).toBe(true);

    const rateSupabase = {
      rpc: vi.fn().mockResolvedValue({
        data: null,
        error: { message: 'RATE_LIMIT: Please wait' },
      }),
    };
    const rateRes = await publishLocation(rateSupabase, {
      tripId: 'bus-demo-a',
      sessionId: 'sess',
      reading: { latitude: 7.4, longitude: 81.8, accuracyMeters: 10, capturedAt: Date.now() },
    });
    expect(rateRes.ok).toBe(false);
    expect(rateRes.rateLimited).toBe(true);
  });

  it('loads public locations and handles Realtime location updates + channel cleanup', async () => {
    let changeHandler = null;
    const mockChannel = {
      on: vi.fn((_t, _f, cb) => {
        changeHandler = cb;
        return mockChannel;
      }),
      subscribe: vi.fn(() => mockChannel),
    };

    const mockSupabase = {
      from: () => ({
        select: () =>
          Promise.resolve({
            data: [
              {
                trip_id: 'bus-demo-a',
                latitude: 7.4167,
                longitude: 81.8167,
                accuracy_meters: 20,
                sharing_active: true,
                received_at: NOW_ISO,
                expires_at: '2026-11-28T07:21:30+05:30',
                location_source: 'browser_geolocation',
                revision: 1,
              },
            ],
            error: null,
          }),
      }),
      channel: vi.fn(() => mockChannel),
      removeChannel: vi.fn(),
    };

    const loaded = await loadPublicLocations(mockSupabase);
    expect(loaded.ok).toBe(true);
    expect(loaded.locations['bus-demo-a'].latitude).toBe(7.4167);

    const events = [];
    const unsub = subscribeToPublicLocations(mockSupabase, {
      onLocationChange: (loc) => events.push(loc),
    });

    changeHandler({
      eventType: 'UPDATE',
      new: {
        trip_id: 'bus-demo-a',
        latitude: null,
        longitude: null,
        sharing_active: false,
        location_source: 'none',
        revision: 2,
      },
    });
    expect(events[0].sharingActive).toBe(false);
    expect(events[0].latitude).toBeNull();

    unsub();
    expect(mockSupabase.removeChannel).toHaveBeenCalledWith(mockChannel);
    expect(mapDbLocationToApp(null)).toBeNull();
  });
});

