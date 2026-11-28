import { describe, it, expect } from 'vitest';
import { createInitialBuses } from '../data/busData';
import { createSeatsForLayout } from '../utils/bookingValidation';
import {
  buildBookableBusItem,
  filterAndSortBookableBuses,
  getColomboDateKey,
} from '../utils/bookableBuses';
import { createLocalDemoBooking, getLocalSeatAvailability } from '../services/bookingService';
import { mapDbTripToBus } from '../services/supabaseTransitRepository';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
}

describe('Phase 16.1 — Book Bus Listing, 10 Sample Buses & Filters', () => {
  const now = Date.now();
  const buses = createInitialBuses(now);

  it('includes all 10 required sample bookable buses with valid future schedules and seat capacities', () => {
    const expectedNames = [
      'Express Bus A',
      'Local Bus B',
      'Eastern Express',
      'Lanka Super Express',
      'City Rider',
      'Coastal Express',
      'Oluvil Shuttle',
      'Eastern Comfort',
      'Student Express',
      'Green Line Express',
    ];

    const list = filterAndSortBookableBuses(buses, {}, {}, now);
    for (const name of expectedNames) {
      const found = list.find((b) => b.name === name);
      expect(found, `Missing sample bus: ${name}`).toBeTruthy();
      expect(found.isBookingOpen).toBe(true);
      expect(found.totalSeats).toBeGreaterThanOrEqual(30);
      expect(found.availableSeats).toBe(found.totalSeats);
      expect(found.paymentMethod).toBe('Pay on Boarding');
    }
  });

  it('supports 30, 32, 36, and 40 seat layouts', () => {
    expect(createSeatsForLayout('layout-30-standard')).toHaveLength(30);
    expect(createSeatsForLayout('layout-32-standard')).toHaveLength(32);
    expect(createSeatsForLayout('layout-36-standard')).toHaveLength(36);
    expect(createSeatsForLayout('layout-40-standard')).toHaveLength(40);
  });

  it('filters by route, bus type, travel date, amenities, and sorts by lowest fare', () => {
    const kalmToOluvil = filterAndSortBookableBuses(
      buses,
      { fromStopId: 'kalmunai', toStopId: 'oluvil', sortBy: 'lowest_fare' },
      {},
      now
    );
    expect(kalmToOluvil.length).toBeGreaterThanOrEqual(3);
    expect(kalmToOluvil[0].fareLKR).toBeLessThanOrEqual(kalmToOluvil[1].fareLKR);

    const luxuryOnly = filterAndSortBookableBuses(
      buses,
      { busTypes: ['Luxury'], amenities: ['Wi-Fi'] },
      {},
      now
    );
    expect(luxuryOnly.map((b) => b.name)).toContain('Lanka Super Express');

    const firstDateKey = getColomboDateKey(kalmToOluvil[0].departureMs);
    const sameDate = filterAndSortBookableBuses(
      buses,
      { travelDate: firstDateKey },
      {},
      now
    );
    expect(sameDate.length).toBeGreaterThan(0);
    expect(sameDate.every((b) => b.travelDateKey === firstDateKey)).toBe(true);
  });

  it('computes available seats from actual seat allocations after booking', () => {
    const storage = createMemoryStorage();
    const targetBus = buses.find((b) => b.id === 'bus-book-oluvil-shuttle');
    expect(targetBus.seatCapacity).toBe(30);

    const res = createLocalDemoBooking({
      trip: targetBus,
      boardingStopId: 'kalmunai',
      destinationStopId: 'oluvil',
      seatIds: ['layout-30-standard-s1', 'layout-30-standard-s2'],
      idempotencyKey: 'idem-shuttle-1',
      storage,
    });
    expect(res.ok).toBe(true);

    const seats = getLocalSeatAvailability(
      targetBus.id,
      storage,
      targetBus.seatLayoutId,
      targetBus.seatCapacity
    );
    const item = buildBookableBusItem(targetBus, {
      fromStopId: 'kalmunai',
      toStopId: 'oluvil',
      seats,
      nowMs: now,
    });
    expect(item.totalSeats).toBe(30);
    expect(item.availableSeats).toBe(28);
    expect(item.reservedSeats).toBe(2);
  });

  it('maps booking_enabled and seat_layout_id in Supabase mapDbTripToBus', () => {
    const mapped = mapDbTripToBus(
      {
        id: 'bus-demo-a',
        bus_id: 'bus-demo-a',
        route_id: 'route-kalm-akka',
        scheduled_start_at: new Date(now + 3600000).toISOString(),
        stop_offsets: [0, 6, 12, 19, 25, 32, 40],
        fare_multiplier: 1.3333,
        current_stop_index: 0,
        status: 'Scheduled',
        crowd_level: 'Low',
        booking_enabled: true,
        seat_layout_id: 'layout-32-standard',
      },
      {
        'bus-demo-a': {
          id: 'bus-demo-a',
          name: 'Express Bus A',
          registration_number: 'EP-4582',
          bus_type: 'Express',
          operator_name: 'Eastern Demo Transit (Fictional)',
          amenities: ['Air Conditioning'],
          seat_capacity: 32,
        },
      }
    );

    expect(mapped).toBeTruthy();
    expect(mapped.bookingEnabled).toBe(true);
    expect(mapped.seatLayoutId).toBe('layout-32-standard');
    expect(mapped.seatCapacity).toBe(32);
    expect(mapped.amenities).toEqual(['Air Conditioning']);
  });
});

