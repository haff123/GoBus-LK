import { ROUTE_MAP } from '../data/busData';
import { calculateSegmentFare } from './transitEngine';

export const MAX_SEATS_PER_BOOKING = 4;

export function getSeatCountFromLayout(layoutId = 'layout-32-standard', fallbackCount = 32) {
  if (typeof layoutId === 'string') {
    const match = layoutId.match(/layout-(\d+)/i);
    if (match) {
      const parsed = Number(match[1]);
      if (Number.isInteger(parsed) && parsed > 0) return parsed;
    }
  }
  return Number.isInteger(fallbackCount) && fallbackCount > 0 ? fallbackCount : 32;
}

export function createSeatsForLayout(
  layoutId = 'layout-32-standard',
  totalSeats = getSeatCountFromLayout(layoutId, 32)
) {
  const count = Number.isInteger(totalSeats) && totalSeats > 0 ? totalSeats : 32;
  const seats = [];
  for (let n = 1; n <= count; n++) {
    const rowNumber = Math.floor((n - 1) / 4) + 1;
    const colNumber = ((n - 1) % 4) + 1;
    seats.push({
      id: `${layoutId}-s${n}`,
      layoutId,
      seatNumber: String(n),
      rowNumber,
      colNumber,
      seatCategory: colNumber === 1 || colNumber === 4 ? 'Window' : 'Aisle',
      isReservable: true,
      isAccessible: false,
      occupiedSegments: [],
    });
  }
  return seats;
}

export function createSample32Seats(layoutId = 'layout-32-standard') {
  return createSeatsForLayout(layoutId, 32);
}

export function isSeatAvailableForSegment(
  occupiedSegments = [],
  boardingIdx,
  destIdx
) {
  if (!Number.isInteger(boardingIdx) || !Number.isInteger(destIdx) || boardingIdx >= destIdx) {
    return false;
  }
  const occupiedSet = new Set(occupiedSegments);
  for (let seg = boardingIdx; seg < destIdx; seg++) {
    if (occupiedSet.has(seg)) return false;
  }
  return true;
}

export function validateBookingRequest({
  trip,
  boardingStopId,
  destinationStopId,
  seatIds,
  maxSeats = MAX_SEATS_PER_BOOKING,
}) {
  if (!trip) return { ok: false, error: 'Selected trip was not found.' };
  if (!trip.bookingEnabled) {
    return { ok: false, error: 'Reservations are not enabled for this bus.' };
  }
  if (trip.status === 'Completed' || trip.status === 'Cancelled') {
    return { ok: false, error: 'This trip is no longer available for booking.' };
  }
  if (
    Number.isFinite(trip.bookingClosesAt) &&
    Date.now() > trip.bookingClosesAt
  ) {
    return { ok: false, error: 'The booking window for this trip has closed.' };
  }

  const route = ROUTE_MAP[trip.routeId];
  if (!route) return { ok: false, error: 'Route configuration not found.' };

  const boardIdx = route.stopIds.indexOf(boardingStopId);
  const destIdx = route.stopIds.indexOf(destinationStopId);

  if (boardIdx === -1 || destIdx === -1 || boardIdx >= destIdx) {
    return { ok: false, error: 'Invalid boarding or destination stop.' };
  }

  if (trip.status === 'Active' && (trip.currentStopIndex || 0) > boardIdx) {
    return { ok: false, error: 'Bus has already passed the selected boarding stop.' };
  }

  if (!Array.isArray(seatIds) || seatIds.length === 0) {
    return { ok: false, error: 'Please select at least one available seat.' };
  }

  if (seatIds.length > maxSeats) {
    return { ok: false, error: `You can select up to ${maxSeats} seats per booking.` };
  }

  const seatFare = calculateSegmentFare(route, boardIdx, destIdx, trip.fareMultiplier);
  const totalFare = seatFare * seatIds.length;

  return {
    ok: true,
    boardIdx,
    destIdx,
    seatFare,
    totalFare,
  };
}

export function generateIdempotencyKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `idem-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

