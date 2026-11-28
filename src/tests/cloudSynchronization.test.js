import { describe, expect, it, vi } from 'vitest';
import { subscribeToCloudTrips } from '../services/supabaseTransitRepository';
import { evaluateJourneyGuardian } from '../utils/journeyGuardian';
import { createInitialBuses } from '../data/busData';

const REF_0720_MS = Date.parse('2026-11-28T07:20:00+05:30');
const DEADLINE_0800_MS = Date.parse('2026-11-28T08:00:00+05:30');

describe('Cloud Realtime Synchronization & Journey Guardian Recalculation (Mocked)', () => {
  it('processes Realtime postgres_changes events and cleans up the channel on unsubscribe', () => {
    let changeHandler = null;
    let statusHandler = null;

    const mockChannel = {
      on: vi.fn((_type, _filter, cb) => {
        changeHandler = cb;
        return mockChannel;
      }),
      subscribe: vi.fn((cb) => {
        statusHandler = cb;
        return mockChannel;
      }),
    };

    const mockSupabase = {
      channel: vi.fn(() => mockChannel),
      removeChannel: vi.fn(),
    };

    const received = [];
    const statuses = [];

    const unsubscribe = subscribeToCloudTrips(mockSupabase, {
      busMetaMap: {
        'bus-demo-a': {
          registration_number: 'EP-4582',
          name: 'Express Bus A',
          bus_type: 'Express',
        },
      },
      onTripChange: (evt) => received.push(evt),
      onStatusChange: (st) => statuses.push(st),
    });

    statusHandler('SUBSCRIBED');
    expect(statuses).toEqual(['SUBSCRIBED']);

    changeHandler({
      eventType: 'UPDATE',
      new: {
        id: 'bus-demo-a',
        bus_id: 'bus-demo-a',
        route_id: 'route-kalm-akka',
        scheduled_start_at: '2026-11-28T07:25:00+05:30',
        stop_offsets: [0, 6, 12, 19, 25, 32, 40],
        fare_multiplier: 1.3333,
        current_stop_index: 1,
        delay_minutes: 20,
        delay_reason: 'Traffic',
        crowd_level: 'Low',
        status: 'Active',
        updated_at: '2026-11-28T07:21:00+05:30',
        revision: 2,
      },
    });

    expect(received.length).toBe(1);
    expect(received[0].bus.delayMinutes).toBe(20);
    expect(received[0].bus.revision).toBe(2);

    unsubscribe();
    expect(mockSupabase.removeChannel).toHaveBeenCalledWith(mockChannel);
  });

  it('recalculates Journey Guardian when a cloud delay event arrives (delay counted once)', () => {
    const buses = createInitialBuses(REF_0720_MS);
    const updatedBuses = buses.map((b) =>
      b.id === 'bus-demo-a' ? { ...b, delayMinutes: 20, revision: 2 } : b
    );

    const guardianRes = evaluateJourneyGuardian({
      buses: updatedBuses,
      fromStopId: 'kalmunai',
      toStopId: 'oluvil',
      nowMs: REF_0720_MS,
      walkToStopMinutes: 3,
      safetyBufferMinutes: 2,
      arriveBeforeEnabled: true,
      deadlineMs: DEADLINE_0800_MS,
      budgetEnabled: true,
      maxBudgetLKR: 100,
      monitoredBusId: 'bus-demo-a',
      isMonitoring: true,
    });

    expect(guardianRes.disruptionDetected).toBe(true);
    expect(guardianRes.recommendedJourney.id).toBe('bus-demo-b');
    expect(guardianRes.arrivalImprovementVsMonitored).toBe(15);
    expect(guardianRes.fareSavingsVsMonitored).toBe(20);
  });
});

