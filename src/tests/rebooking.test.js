import { describe, it, expect } from 'vitest';
import { createLocalDemoBooking } from '../services/bookingService';
import { findAlternativeReservationTrips, rebookBusJourney } from '../services/rebookingService';
import { verifyBusTicket } from '../services/ticketService';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
}

const now = Date.now();

const originalTrip = {
  id: 'bus-orig',
  name: 'Original Bus',
  registrationNumber: 'EP-0001',
  routeId: 'route-akka-batti',
  status: 'Active',
  currentStopIndex: 0,
  scheduledStartTime: now - 5 * 60 * 1000,
  delayMinutes: 45,
  fareMultiplier: 1,
  bookingEnabled: true,
  seatLayoutId: 'layout-32-standard',
};

const altTrip = {
  id: 'bus-alt',
  name: 'Faster Alternative',
  registrationNumber: 'EP-0002',
  routeId: 'route-akka-batti',
  status: 'Scheduled',
  currentStopIndex: 0,
  scheduledStartTime: now + 10 * 60 * 1000,
  delayMinutes: 0,
  fareMultiplier: 1,
  bookingEnabled: true,
  seatLayoutId: 'layout-32-standard',
};

const nonBookableTrip = {
  ...altTrip,
  id: 'bus-no-book',
  bookingEnabled: false,
};

describe('Smart Rebooking for Booked Passengers', () => {
  it('filters alternative trips by bookingEnabled, budget, and arrival deadline', () => {
    const fakeBooking = {
      id: 'bk-1',
      tripId: originalTrip.id,
      boardingStopId: 'akkaraipattu',
      destinationStopId: 'oluvil',
      passengerCount: 1,
    };

    const alts = findAlternativeReservationTrips({
      originalBooking: fakeBooking,
      buses: [originalTrip, altTrip, nonBookableTrip],
      maxBudgetLKR: 500,
      nowMs: now,
    });

    expect(alts.map((b) => b.id)).toEqual(['bus-alt']);
  });

  it('atomically creates replacement booking and invalidates original ticket while keeping original intact on failure', async () => {
    const storage = createMemoryStorage();
    const origRes = createLocalDemoBooking({
      trip: { ...originalTrip, status: 'Scheduled' },
      boardingStopId: 'akkaraipattu',
      destinationStopId: 'oluvil',
      seatIds: ['layout-32-standard-s2'],
      idempotencyKey: 'idem-orig',
      storage,
    });
    expect(origRes.ok).toBe(true);
    const origBooking = origRes.booking;
    const origToken = origBooking.tickets[0].qrToken;

    // Failure case (no seats selected) must preserve original booking as Confirmed
    const failRebook = await rebookBusJourney({
      isCloudMode: false,
      originalBooking: origBooking,
      newTrip: altTrip,
      seatIds: [],
      idempotencyKey: 'idem-rebook-fail',
      storage,
    });
    expect(failRebook.ok).toBe(false);

    const stillValid = await verifyBusTicket({
      isCloudMode: false,
      ticketToken: origToken,
      tripId: originalTrip.id,
      storage,
    });
    expect(stillValid.ok).toBe(true);

    // Success case creates new Confirmed booking and invalidates original ticket
    const okRebook = await rebookBusJourney({
      isCloudMode: false,
      originalBooking: origBooking,
      newTrip: altTrip,
      seatIds: ['layout-32-standard-s5'],
      idempotencyKey: 'idem-rebook-ok',
      storage,
    });
    expect(okRebook.ok).toBe(true);
    expect(okRebook.booking.tripId).toBe(altTrip.id);
    expect(okRebook.booking.rebookedFromId).toBe(origBooking.id);

    const oldTokenCheck = await verifyBusTicket({
      isCloudMode: false,
      ticketToken: origToken,
      tripId: originalTrip.id,
      storage,
    });
    expect(oldTokenCheck.ok).toBe(false);
    expect(oldTokenCheck.result).toBe('Cancelled Ticket');
  });
});
