import { ROUTE_MAP, STOP_MAP } from '../data/busData';
import { calculateSegmentFare, formatTimeClock } from './transitEngine';

const MIN_MS = 60 * 1000;

export function buildPublicStopUrl(stopId, origin = '') {
  if (!stopId || !STOP_MAP[stopId]) return '';
  const cleanOrigin = (origin || '').replace(/\/+$/, '');
  return `${cleanOrigin}/stop/${encodeURIComponent(stopId)}`;
}

/**
 * Returns upcoming buses serving `stopId` (either starting there or passing through).
 */
export function getUpcomingBusesForStop(
  buses,
  stopId,
  destinationStopId = '',
  nowMs = Date.now()
) {
  if (!Array.isArray(buses) || !STOP_MAP[stopId]) return [];

  const upcoming = [];

  for (const bus of buses) {
    if (!bus || bus.status === 'Completed' || bus.status === 'Cancelled') continue;
    const route = ROUTE_MAP[bus.routeId];
    if (!route) continue;

    const stopIndex = route.stopIds.indexOf(stopId);
    if (stopIndex === -1 || stopIndex === route.stopIds.length - 1) continue;
    if (bus.status === 'Active' && (bus.currentStopIndex || 0) > stopIndex) continue;

    if (destinationStopId) {
      const destIdx = route.stopIds.indexOf(destinationStopId);
      if (destIdx === -1 || destIdx <= stopIndex) continue;
    }

    const offsetMin =
      Array.isArray(bus.stopOffsets) && typeof bus.stopOffsets[stopIndex] === 'number'
        ? bus.stopOffsets[stopIndex]
        : 0;
    const delayMin = Math.max(0, Math.round(Number(bus.delayMinutes) || 0));
    const etaMs = bus.scheduledStartTime + (offsetMin + delayMin) * MIN_MS;

    if (etaMs < nowMs - 5 * MIN_MS) continue;

    const waitMinutes = Math.max(0, Math.round((etaMs - nowMs) / MIN_MS));
    const targetDestId =
      destinationStopId || route.stopIds[route.stopIds.length - 1];
    const targetDestIdx = route.stopIds.indexOf(targetDestId);

    const estimatedFareLKR = calculateSegmentFare(
      route,
      stopIndex,
      targetDestIdx,
      bus.fareMultiplier
    );

    upcoming.push({
      ...bus,
      route,
      etaMs,
      etaFormatted: formatTimeClock(etaMs),
      waitMinutes,
      destinationName: STOP_MAP[targetDestId]?.name || targetDestId,
      estimatedFareLKR,
    });
  }

  return upcoming.sort((a, b) => a.etaMs - b.etaMs);
}

