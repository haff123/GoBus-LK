import {
  createSeatsForLayout,
  getSeatCountFromLayout,
  isSeatAvailableForSegment,
  validateBookingRequest,
} from '../utils/bookingValidation';
import { ROUTE_MAP } from '../data/busData';

export const DEMO_BOOKINGS_KEY = 'gobus-lk-demo-bookings-v1';
const SESSION_TICKETS_KEY = 'gobus-lk-session-tickets-v1';

export function saveSessionTicketToken(ticketId, qrToken) {
  try {
    const raw = globalThis.sessionStorage?.getItem(SESSION_TICKETS_KEY);
    const map = raw ? JSON.parse(raw) : {};
    map[ticketId] = qrToken;
    globalThis.sessionStorage?.setItem(SESSION_TICKETS_KEY, JSON.stringify(map));
  } catch {
    // Ignore sessionStorage errors
  }
}

export function getSessionTicketToken(ticketId) {
  try {
    const raw = globalThis.sessionStorage?.getItem(SESSION_TICKETS_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw);
    return map[ticketId] || null;
  } catch {
    return null;
  }
}

export function loadLocalDemoBookings(storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem(DEMO_BOOKINGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalDemoBookings(bookings, storage = globalThis.localStorage) {
  try {
    storage?.setItem(DEMO_BOOKINGS_KEY, JSON.stringify(bookings));
    return true;
  } catch {
    return false;
  }
}

export function getLocalSeatAvailability(
  tripId,
  storage = globalThis.localStorage,
  layoutId = 'layout-32-standard',
  seatCapacity = getSeatCountFromLayout(layoutId, 32)
) {
  const baseSeats = createSeatsForLayout(layoutId, seatCapacity);
  const bookings = loadLocalDemoBookings(storage).filter(
    (b) => b.tripId === tripId && (b.bookingStatus === 'Confirmed' || b.bookingStatus === 'Boarded')
  );

  const occupiedMap = {};
  for (const b of bookings) {
    for (const seatId of b.seatIds || []) {
      if (!occupiedMap[seatId]) occupiedMap[seatId] = new Set();
      for (let seg = b.boardingStopIndex; seg < b.destinationStopIndex; seg++) {
        occupiedMap[seatId].add(seg);
      }
    }
  }

  return baseSeats.map((s) => ({
    ...s,
    occupiedSegments: occupiedMap[s.id] ? [...occupiedMap[s.id]] : [],
  }));
}

export function createLocalDemoBooking({
  trip,
  boardingStopId,
  destinationStopId,
  seatIds,
  idempotencyKey,
  storage = globalThis.localStorage,
}) {
  const check = validateBookingRequest({
    trip,
    boardingStopId,
    destinationStopId,
    seatIds,
  });
  if (!check.ok) return { ok: false, error: check.error };

  const existingBookings = loadLocalDemoBookings(storage);
  const dup = existingBookings.find((b) => b.idempotencyKey === idempotencyKey);
  if (dup) {
    return { ok: true, booking: dup, idempotent: true };
  }

  const seats = getLocalSeatAvailability(
    trip.id,
    storage,
    trip.seatLayoutId || 'layout-32-standard',
    trip.seatCapacity || getSeatCountFromLayout(trip.seatLayoutId, 32)
  );
  for (const seatId of seatIds) {
    const seat = seats.find((s) => s.id === seatId);
    if (!seat || !isSeatAvailableForSegment(seat.occupiedSegments, check.boardIdx, check.destIdx)) {
      return {
        ok: false,
        conflict: true,
        error: 'This seat has just been reserved by another passenger. Please select another seat.',
      };
    }
  }

  const now = Date.now();
  const ref = `GB-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  const bookingId = `demo-bk-${now}`;

  const tickets = seatIds.map((seatId, idx) => {
    const seatObj = seats.find((s) => s.id === seatId);
    const ticketId = `demo-tkt-${now}-${idx}`;
    const token = `gbk_demo_${now}_${idx}_${Math.random().toString(36).slice(2, 10)}`;
    saveSessionTicketToken(ticketId, token);
    return {
      id: ticketId,
      bookingId,
      seatId,
      seatNumber: seatObj?.seatNumber || seatId,
      ticketReference: `TKT-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
      ticketStatus: 'Valid',
      qrToken: token,
      issuedAt: now,
      validUntil: trip.scheduledStartTime + 6 * 3600 * 1000,
      boardedAt: null,
    };
  });

  const route = ROUTE_MAP[trip.routeId];
  const booking = {
    id: bookingId,
    bookingReference: ref,
    tripId: trip.id,
    busName: trip.name,
    registrationNumber: trip.registrationNumber,
    routeName: route?.name || trip.routeId,
    boardingStopId,
    destinationStopId,
    boardingStopIndex: check.boardIdx,
    destinationStopIndex: check.destIdx,
    scheduledStartTime: trip.scheduledStartTime,
    seatIds,
    seatNumbers: tickets.map((t) => t.seatNumber),
    passengerCount: seatIds.length,
    seatFare: check.seatFare,
    totalFare: check.totalFare,
    currency: 'LKR',
    bookingStatus: 'Confirmed',
    paymentMethod: 'Pay on Boarding',
    paymentStatus: 'Unpaid',
    createdAt: now,
    isDemo: true,
    idempotencyKey,
    tickets,
  };

  saveLocalDemoBookings([booking, ...existingBookings], storage);
  return { ok: true, booking };
}

export function cancelLocalDemoBooking(
  bookingId,
  reason = '',
  storage = globalThis.localStorage
) {
  const bookings = loadLocalDemoBookings(storage);
  const target = bookings.find((b) => b.id === bookingId);
  if (!target) return { ok: false, error: 'Booking not found.' };
  if (target.bookingStatus !== 'Confirmed' && target.bookingStatus !== 'Rebooking Required') {
    return { ok: false, error: 'Only unboarded confirmed bookings can be cancelled.' };
  }

  const updated = bookings.map((b) =>
    b.id === bookingId
      ? {
          ...b,
          bookingStatus: 'Cancelled',
          cancelledAt: Date.now(),
          cancellationReason: reason,
          tickets: (b.tickets || []).map((t) => ({ ...t, ticketStatus: 'Cancelled' })),
        }
      : b
  );
  saveLocalDemoBookings(updated, storage);
  return { ok: true, bookings: updated };
}

export async function createCloudBooking(
  supabase,
  { tripId, boardingStopId, destinationStopId, seatIds, idempotencyKey }
) {
  if (!supabase) return { ok: false, error: 'Cloud service unavailable.' };
  try {
    const { data, error } = await supabase.rpc('create_bus_booking', {
      p_trip_id: tripId,
      p_boarding_stop_id: boardingStopId,
      p_destination_stop_id: destinationStopId,
      p_seat_ids: seatIds,
      p_idempotency_key: idempotencyKey,
    });

    if (error) {
      const msg = error.message || 'Unable to confirm booking.';
      return {
        ok: false,
        conflict: msg.includes('SEAT_CONFLICT'),
        error: msg.includes('SEAT_CONFLICT')
          ? 'This seat has just been reserved by another passenger. Please select another seat.'
          : msg,
      };
    }

    if (Array.isArray(data?.tickets)) {
      for (const t of data.tickets) {
        if (t.ticket_id && t.qr_token) {
          saveSessionTicketToken(t.ticket_id, t.qr_token);
        }
      }
    }

    return { ok: true, data };
  } catch {
    return { ok: false, error: 'Network error while creating reservation.' };
  }
}

export async function cancelCloudBooking(supabase, bookingId, reason = '') {
  if (!supabase) return { ok: false, error: 'Cloud service unavailable.' };
  try {
    const { data, error } = await supabase.rpc('cancel_bus_booking', {
      p_booking_id: bookingId,
      p_reason: reason,
    });
    if (error) return { ok: false, error: error.message || 'Cancellation failed.' };
    return { ok: true, data };
  } catch {
    return { ok: false, error: 'Network error while cancelling reservation.' };
  }
}

export async function loadCloudSeatAvailability(supabase, tripId) {
  if (!supabase) return { ok: false, seats: [], error: 'Cloud unavailable.' };
  try {
    const { data, error } = await supabase
      .from('seat_availability_public')
      .select('trip_id, seat_id, seat_number, occupied_segments, is_reservable, revision')
      .eq('trip_id', tripId);

    if (error) return { ok: false, seats: [], error: error.message };
    const seats = (data || []).map((row) => ({
      id: row.seat_id,
      seatNumber: row.seat_number,
      occupiedSegments: row.occupied_segments || [],
      isReservable: row.is_reservable,
      revision: row.revision,
    }));
    return { ok: true, seats };
  } catch {
    return { ok: false, seats: [], error: 'Unable to load seat availability.' };
  }
}

