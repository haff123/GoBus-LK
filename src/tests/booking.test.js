import { describe, it, expect, vi } from 'vitest';
import {
  createSample32Seats,
  isSeatAvailableForSegment,
  validateBookingRequest,
  MAX_SEATS_PER_BOOKING,
} from '../utils/bookingValidation';
import {
  createLocalDemoBooking,
  cancelLocalDemoBooking,
  getLocalSeatAvailability,
  createCloudBooking,
  cancelCloudBooking,
} from '../services/bookingService';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
}

const sampleTrip = {
  id: 'bus-test-1',
  name: 'SEUSL Express Demo',
  registrationNumber: 'EP-ND-4521',
  routeId: 'route-akka-batti',
  status: 'Scheduled',
  currentStopIndex: 0,
  scheduledStartTime: Date.now() + 60 * 60 * 1000,
  fareMultiplier: 1,
  bookingEnabled: true,
  seatLayoutId: 'layout-32-standard',
};

describe('Smart Bus Booking — Segment Seat Availability & Validation', () => {
  it('generates 32 standard 2x2 seats', () => {
    const seats = createSample32Seats('layout-32-standard');
    expect(seats).toHaveLength(32);
    expect(seats[0].seatCategory).toBe('Window');
    expect(seats[1].seatCategory).toBe('Aisle');
    expect(seats[31].rowNumber).toBe(8);
  });

  it('allows non-overlapping segment bookings on the same seat and blocks overlapping ones', () => {
    // Occupied for segments 0 and 1 (akkaraipattu -> oluvil)
    const occupied = [0, 1];
    // Non-overlapping: oluvil (idx 2) -> kalmunai (idx 6)
    expect(isSeatAvailableForSegment(occupied, 2, 6)).toBe(true);
    // Overlapping: addalaichenai (idx 1) -> nintavur (idx 3)
    expect(isSeatAvailableForSegment(occupied, 1, 3)).toBe(false);
    // Invalid reverse range
    expect(isSeatAvailableForSegment(occupied, 4, 2)).toBe(false);
  });

  it('rejects more than MAX_SEATS_PER_BOOKING seats and trips with bookingEnabled=false', () => {
    const overLimit = validateBookingRequest({
      trip: sampleTrip,
      boardingStopId: 'akkaraipattu',
      destinationStopId: 'kalmunai',
      seatIds: ['s1', 's2', 's3', 's4', 's5'],
    });
    expect(overLimit.ok).toBe(false);
    expect(overLimit.error).toContain(String(MAX_SEATS_PER_BOOKING));

    const disabledTrip = validateBookingRequest({
      trip: { ...sampleTrip, bookingEnabled: false },
      boardingStopId: 'akkaraipattu',
      destinationStopId: 'kalmunai',
      seatIds: ['s1'],
    });
    expect(disabledTrip.ok).toBe(false);
  });

  it('creates local demo bookings, enforces idempotency, allows non-overlapping segments, and releases seats on cancellation', () => {
    const storage = createMemoryStorage();

    // Leg 1: akkaraipattu (0) -> oluvil (2) on seat 1
    const first = createLocalDemoBooking({
      trip: sampleTrip,
      boardingStopId: 'akkaraipattu',
      destinationStopId: 'oluvil',
      seatIds: ['layout-32-standard-s1'],
      idempotencyKey: 'idem-leg-1',
      storage,
    });
    expect(first.ok).toBe(true);
    expect(first.booking.paymentMethod).toBe('Pay on Boarding');
    expect(first.booking.isDemo).toBe(true);

    // Idempotent retry returns the same booking without conflict
    const retry = createLocalDemoBooking({
      trip: sampleTrip,
      boardingStopId: 'akkaraipattu',
      destinationStopId: 'oluvil',
      seatIds: ['layout-32-standard-s1'],
      idempotencyKey: 'idem-leg-1',
      storage,
    });
    expect(retry.ok).toBe(true);
    expect(retry.idempotent).toBe(true);
    expect(retry.booking.id).toBe(first.booking.id);

    // Overlapping leg: addalaichenai (1) -> nintavur (3) on seat 1 must conflict
    const overlap = createLocalDemoBooking({
      trip: sampleTrip,
      boardingStopId: 'addalaichenai',
      destinationStopId: 'nintavur',
      seatIds: ['layout-32-standard-s1'],
      idempotencyKey: 'idem-overlap',
      storage,
    });
    expect(overlap.ok).toBe(false);
    expect(overlap.conflict).toBe(true);

    // Non-overlapping leg: oluvil (2) -> kalmunai (6) on seat 1 succeeds
    const leg2 = createLocalDemoBooking({
      trip: sampleTrip,
      boardingStopId: 'oluvil',
      destinationStopId: 'kalmunai',
      seatIds: ['layout-32-standard-s1'],
      idempotencyKey: 'idem-leg-2',
      storage,
    });
    expect(leg2.ok).toBe(true);

    // Cancel leg 1 -> segments 0,1 released while segments 2..5 stay occupied
    const cancelled = cancelLocalDemoBooking(first.booking.id, 'Changed plan', storage);
    expect(cancelled.ok).toBe(true);

    const seats = getLocalSeatAvailability(sampleTrip.id, storage);
    const seat1 = seats.find((s) => s.id === 'layout-32-standard-s1');
    expect(isSeatAvailableForSegment(seat1.occupiedSegments, 0, 2)).toBe(true);
    expect(isSeatAvailableForSegment(seat1.occupiedSegments, 2, 6)).toBe(false);
  });

  it('handles mocked Supabase RPC conflicts cleanly on cloud booking and cancellation', async () => {
    const conflictSupabase = {
      rpc: vi.fn().mockResolvedValue({
        data: null,
        error: { code: '23505', message: 'SEAT_CONFLICT: This seat is already allocated for this segment.' },
      }),
    };

    const res = await createCloudBooking(conflictSupabase, {
      tripId: 'bus-1',
      boardingStopId: 'akkaraipattu',
      destinationStopId: 'kalmunai',
      seatIds: ['s1'],
      idempotencyKey: 'idem-cloud-1',
    });

    expect(res.ok).toBe(false);
    expect(res.conflict).toBe(true);

    const okSupabase = {
      rpc: vi.fn().mockResolvedValue({ data: { cancelled: true }, error: null }),
    };
    const cancelRes = await cancelCloudBooking(okSupabase, 'bk-1', 'User cancelled');
    expect(cancelRes.ok).toBe(true);
  });
});
