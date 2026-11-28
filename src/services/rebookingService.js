import { findMatchingBuses } from '../utils/transitEngine';
import {
  createLocalDemoBooking,
  loadLocalDemoBookings,
  saveLocalDemoBookings,
} from './bookingService';

export function findAlternativeReservationTrips({
  originalBooking,
  buses = [],
  deadlineMs = null,
  maxBudgetLKR = null,
  nowMs = Date.now(),
}) {
  if (!originalBooking) return [];

  const matches = findMatchingBuses(
    buses,
    originalBooking.boardingStopId,
    originalBooking.destinationStopId,
    nowMs
  );

  return matches
    .filter((bus) => {
      if (bus.id === originalBooking.tripId) return false;
      if (!bus.bookingEnabled) return false;
      if (maxBudgetLKR !== null && bus.estimatedFareLKR * originalBooking.passengerCount > maxBudgetLKR) {
        return false;
      }
      if (deadlineMs !== null && bus.estimatedDestinationArrivalMs > deadlineMs) {
        return false;
      }
      return true;
    })
    .sort((a, b) => a.estimatedDestinationArrivalMs - b.estimatedDestinationArrivalMs);
}

export async function rebookBusJourney({
  isCloudMode,
  supabase,
  originalBooking,
  newTrip,
  seatIds,
  idempotencyKey,
  storage = globalThis.localStorage,
}) {
  if (!originalBooking || !newTrip) {
    return { ok: false, error: 'Missing original booking or replacement trip.' };
  }

  if (
    originalBooking.bookingStatus === 'Boarded' ||
    originalBooking.bookingStatus === 'Completed' ||
    originalBooking.bookingStatus === 'Cancelled' ||
    originalBooking.bookingStatus === 'Rebooked'
  ) {
    return {
      ok: false,
      error: 'This booking is not eligible for pre-boarding rebooking.',
    };
  }

  if (isCloudMode) {
    if (!supabase) return { ok: false, error: 'Cloud service unavailable.' };
    try {
      const { data, error } = await supabase.rpc('rebook_bus_journey', {
        p_original_booking_id: originalBooking.id,
        p_new_trip_id: newTrip.id,
        p_boarding_stop_id: originalBooking.boardingStopId,
        p_destination_stop_id: originalBooking.destinationStopId,
        p_seat_ids: seatIds,
        p_idempotency_key: idempotencyKey,
      });

      if (error) {
        return { ok: false, error: error.message || 'Rebooking failed.' };
      }
      return { ok: true, data };
    } catch {
      return { ok: false, error: 'Network error during rebooking.' };
    }
  }

  // Local Demo Mode atomic rebooking: create replacement first; keep original if creation fails
  const created = createLocalDemoBooking({
    trip: newTrip,
    boardingStopId: originalBooking.boardingStopId,
    destinationStopId: originalBooking.destinationStopId,
    seatIds,
    idempotencyKey,
    storage,
  });

  if (!created.ok) {
    return created;
  }

  const all = loadLocalDemoBookings(storage).map((b) => {
    if (b.id === originalBooking.id) {
      return {
        ...b,
        bookingStatus: 'Rebooked',
        tickets: (b.tickets || []).map((t) => ({ ...t, ticketStatus: 'Rebooked' })),
      };
    }
    if (b.id === created.booking.id) {
      return { ...b, rebookedFromId: originalBooking.id };
    }
    return b;
  });

  saveLocalDemoBookings(all, storage);
  return { ok: true, booking: { ...created.booking, rebookedFromId: originalBooking.id } };
}

