import { ROUTE_MAP, STOP_MAP, getBusImageUrl } from '../data/busData';
import { calculateSegmentFare } from './transitEngine';
import {
  createSeatsForLayout,
  getSeatCountFromLayout,
  isSeatAvailableForSegment,
} from './bookingValidation';

const COLOMBO_OFFSET_MS = 330 * 60 * 1000;

export function getColomboDateKey(ms) {
  if (!Number.isFinite(ms)) return '';
  const d = new Date(ms + COLOMBO_OFFSET_MS);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatColomboDateTime(ms) {
  if (!Number.isFinite(ms)) return '—';
  return new Intl.DateTimeFormat('en-LK', {
    timeZone: 'Asia/Colombo',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(ms));
}

export function getDeparturePeriod(ms) {
  if (!Number.isFinite(ms)) return 'Morning';
  const d = new Date(ms + COLOMBO_OFFSET_MS);
  const hour = d.getUTCHours();
  if (hour >= 5 && hour < 12) return 'Morning';
  if (hour >= 12 && hour < 17) return 'Afternoon';
  return 'Evening';
}

export function computeAvailableSeatsForSegment(
  seats,
  boardIdx,
  destIdx
) {
  if (!Array.isArray(seats) || seats.length === 0) return 0;
  return seats.filter(
    (s) =>
      s.isReservable !== false &&
      isSeatAvailableForSegment(s.occupiedSegments || [], boardIdx, destIdx)
  ).length;
}

export function buildBookableBusItem(
  bus,
  { fromStopId = '', toStopId = '', seats = null, nowMs = Date.now() } = {}
) {
  if (!bus || !bus.bookingEnabled) return null;
  const route = ROUTE_MAP[bus.routeId];
  if (!route) return null;

  const stopIds = route.stopIds;
  let boardIdx;
  let destIdx;

  if (fromStopId && toStopId) {
    boardIdx = stopIds.indexOf(fromStopId);
    destIdx = stopIds.indexOf(toStopId);
    if (boardIdx === -1 || destIdx === -1 || boardIdx >= destIdx) return null;
  } else if (fromStopId) {
    boardIdx = stopIds.indexOf(fromStopId);
    if (boardIdx === -1 || boardIdx >= stopIds.length - 1) return null;
    destIdx = stopIds.length - 1;
  } else if (toStopId) {
    destIdx = stopIds.indexOf(toStopId);
    if (destIdx <= 0) return null;
    boardIdx = 0;
  } else {
    const defaultFrom = bus.featuredFromStopId || route.startStopId;
    const defaultTo = bus.featuredToStopId || route.destinationStopId;
    boardIdx = Math.max(0, stopIds.indexOf(defaultFrom));
    destIdx = stopIds.indexOf(defaultTo);
    if (destIdx <= boardIdx) {
      boardIdx = 0;
      destIdx = stopIds.length - 1;
    }
  }

  const effectiveFromId = stopIds[boardIdx];
  const effectiveToId = stopIds[destIdx];
  const delayMin = Number(bus.delayMinutes || 0);
  const startOffset = Number(bus.stopOffsets?.[boardIdx] ?? 0);
  const endOffset = Number(bus.stopOffsets?.[destIdx] ?? 0);

  const departureMs = bus.scheduledStartTime + (startOffset + delayMin) * 60000;
  const arrivalMs = bus.scheduledStartTime + (endOffset + delayMin) * 60000;
  const durationMinutes = Math.max(1, Math.round((arrivalMs - departureMs) / 60000));
  const fareLKR = calculateSegmentFare(route, boardIdx, destIdx, bus.fareMultiplier || 1);

  const layoutId = bus.seatLayoutId || 'layout-32-standard';
  const totalSeats = Number(bus.seatCapacity || getSeatCountFromLayout(layoutId, 32));
  const seatList =
    Array.isArray(seats) && seats.length > 0
      ? seats
      : createSeatsForLayout(layoutId, totalSeats);
  const availableSeats = computeAvailableSeatsForSegment(seatList, boardIdx, destIdx);
  const reservedSeats = Math.max(0, totalSeats - availableSeats);

  const windowClosed =
    (Number.isFinite(bus.bookingClosesAt) && nowMs > bus.bookingClosesAt) ||
    bus.status === 'Completed' ||
    bus.status === 'Cancelled' ||
    (bus.status === 'Active' && (bus.currentStopIndex || 0) > boardIdx);

  return {
    ...bus,
    routeName: route.name,
    fromStopId: effectiveFromId,
    toStopId: effectiveToId,
    fromStopName: STOP_MAP[effectiveFromId]?.name || effectiveFromId,
    toStopName: STOP_MAP[effectiveToId]?.name || effectiveToId,
    boardIdx,
    destIdx,
    intermediateStops: stopIds
      .slice(boardIdx, destIdx + 1)
      .map((id) => STOP_MAP[id]?.name || id),
    departureMs,
    arrivalMs,
    travelDateKey: getColomboDateKey(departureMs),
    departurePeriod: getDeparturePeriod(departureMs),
    durationMinutes,
    fareLKR,
    totalSeats,
    availableSeats,
    reservedSeats,
    isBookingOpen: !windowClosed && availableSeats > 0,
    isWindowClosed: windowClosed,
    imageUrl: getBusImageUrl(bus),
    operatorName: bus.operatorName || 'GoBus Demo Partner (Fictional)',
    amenities: Array.isArray(bus.amenities) ? bus.amenities : [],
    paymentMethod: bus.paymentMethod || 'Pay on Boarding',
    cancellationPolicy:
      bus.cancellationPolicy || 'Free cancellation before scheduled departure.',
  };
}

export function filterAndSortBookableBuses(
  buses = [],
  filters = {},
  seatMapByTripId = {},
  nowMs = Date.now()
) {
  const {
    fromStopId = '',
    toStopId = '',
    travelDate = '',
    passengerCount = 1,
    busTypes = [],
    departurePeriod = '',
    maxFare = null,
    minAvailableSeats = 0,
    amenities = [],
    sortBy = 'earliest',
  } = filters;

  const items = buses
    .map((bus) =>
      buildBookableBusItem(bus, {
        fromStopId,
        toStopId,
        seats: seatMapByTripId[bus.id] || null,
        nowMs,
      })
    )
    .filter(Boolean)
    .filter((item) => {
      if (travelDate && item.travelDateKey !== travelDate) return false;
      if (Array.isArray(busTypes) && busTypes.length > 0 && !busTypes.includes(item.type)) {
        return false;
      }
      if (departurePeriod && item.departurePeriod !== departurePeriod) return false;
      if (Number.isFinite(maxFare) && maxFare > 0 && item.fareLKR > maxFare) return false;
      const requiredSeats = Math.max(Number(passengerCount || 1), Number(minAvailableSeats || 0));
      if (requiredSeats > 0 && item.availableSeats < requiredSeats) return false;
      if (Array.isArray(amenities) && amenities.length > 0) {
        const hasAll = amenities.every((a) => item.amenities.includes(a));
        if (!hasAll) return false;
      }
      return true;
    });

  items.sort((a, b) => {
    if (sortBy === 'lowest_fare') return a.fareLKR - b.fareLKR || a.departureMs - b.departureMs;
    if (sortBy === 'fastest') return a.durationMinutes - b.durationMinutes || a.departureMs - b.departureMs;
    if (sortBy === 'most_seats') return b.availableSeats - a.availableSeats || a.departureMs - b.departureMs;
    return a.departureMs - b.departureMs;
  });

  return items;
}

