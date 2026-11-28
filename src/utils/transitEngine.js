import { ROUTE_MAP, STOP_MAP } from '../data/busData';
import { evaluateBusFreshness } from './dataFreshness';

const MIN_MS = 60 * 1000;
export const BOARDING_GRACE_PERIOD_MS = 5 * 60 * 1000;

export const CROWD_RANK = {
  Low: 1,
  Medium: 2,
  Full: 3,
};

function getStopOffsetMinutes(bus, route, stopIndex) {
  if (Array.isArray(bus.stopOffsets) && typeof bus.stopOffsets[stopIndex] === 'number') {
    return bus.stopOffsets[stopIndex];
  }
  if (!Array.isArray(route.segmentDurations)) return stopIndex * 10;
  let sum = 0;
  for (let i = 0; i < stopIndex; i++) {
    sum += Number(route.segmentDurations[i]) || 0;
  }
  return sum;
}

export function calculateSegmentFare(route, fromIndex, toIndex, fareMultiplier = 1) {
  if (!route || !Array.isArray(route.segmentFares) || fromIndex >= toIndex) {
    return 0;
  }
  let baseFare = 0;
  for (let i = fromIndex; i < toIndex; i++) {
    baseFare += Number(route.segmentFares[i]) || 0;
  }
  const scaled = baseFare * (Number(fareMultiplier) || 1);
  return Math.max(0, Math.round(scaled / 5) * 5);
}

/**
 * Matches direct buses for `fromStopId` -> `toStopId` at `nowMs`
 * and computes deterministic ETA, duration, total journey time, and LKR fare.
 */
export function findMatchingBuses(
  buses,
  fromStopId,
  toStopId,
  nowMs = Date.now(),
  routeMap = ROUTE_MAP,
  stopMap = STOP_MAP
) {
  if (!Array.isArray(buses) || !fromStopId || !toStopId || fromStopId === toStopId) {
    return [];
  }
  if (!stopMap[fromStopId] || !stopMap[toStopId]) {
    return [];
  }

  const safeNow = Number.isFinite(nowMs) ? nowMs : Date.now();
  const matches = [];

  for (const bus of buses) {
    if (!bus || bus.status === 'Completed' || bus.status === 'Cancelled') {
      continue;
    }

    const route = routeMap[bus.routeId];
    if (!route || !Array.isArray(route.stopIds)) {
      continue;
    }

    const fromIndex = route.stopIds.indexOf(fromStopId);
    const toIndex = route.stopIds.indexOf(toStopId);

    if (fromIndex === -1 || toIndex === -1 || fromIndex >= toIndex) {
      continue;
    }

    const currentStopIdx = Number.isFinite(bus.currentStopIndex) ? bus.currentStopIndex : 0;

    // Active bus has already passed the selected boarding stop
    if (bus.status === 'Active' && currentStopIdx > fromIndex) {
      continue;
    }

    if (!Number.isFinite(bus.scheduledStartTime)) {
      continue;
    }

    const boardOffsetMin = getStopOffsetMinutes(bus, route, fromIndex);
    const destOffsetMin = getStopOffsetMinutes(bus, route, toIndex);
    const delayMinutes = Math.max(0, Math.round(Number(bus.delayMinutes) || 0));

    const scheduledArrivalMs = bus.scheduledStartTime + boardOffsetMin * MIN_MS;
    const adjustedArrivalMs = scheduledArrivalMs + delayMinutes * MIN_MS;

    const isAtBoardingStop = bus.status === 'Active' && currentStopIdx === fromIndex;
    const withinBoardingGrace =
      isAtBoardingStop && adjustedArrivalMs >= safeNow - BOARDING_GRACE_PERIOD_MS;

    // Exclude expired boarding times unless bus is at boarding stop within grace window
    if (adjustedArrivalMs < safeNow && !withinBoardingGrace) {
      continue;
    }

    const remainingWaitMinutes = Math.max(
      0,
      Math.round((adjustedArrivalMs - safeNow) / MIN_MS)
    );
    const estimatedTravelMinutes = Math.max(1, Math.round(destOffsetMin - boardOffsetMin));
    const totalJourneyMinutes = remainingWaitMinutes + estimatedTravelMinutes;
    const estimatedDestinationArrivalMs =
      adjustedArrivalMs + estimatedTravelMinutes * MIN_MS;
    const freshness = evaluateBusFreshness(bus, safeNow);
    const estimatedFareLKR = calculateSegmentFare(
      route,
      fromIndex,
      toIndex,
      bus.fareMultiplier
    );

    const currentStopId = route.stopIds[currentStopIdx] || route.stopIds[0];

    matches.push({
      ...bus,
      busId: bus.id,
      delayMinutes,
      route,
      fromStopId,
      toStopId,
      boardingStopId: fromStopId,
      destinationStopId: toStopId,
      fromStopName: stopMap[fromStopId]?.name || fromStopId,
      toStopName: stopMap[toStopId]?.name || toStopId,
      fromIndex,
      toIndex,
      currentStopName: stopMap[currentStopId]?.name || currentStopId,
      scheduledArrivalMs,
      adjustedArrivalMs,
      estimatedBoardingMs: adjustedArrivalMs,
      estimatedDestinationArrivalMs,
      remainingWaitMinutes,
      estimatedTravelMinutes,
      totalJourneyMinutes,
      estimatedFareLKR,
      freshness,
      crowdRank: CROWD_RANK[bus.crowdLevel] || 2,
      orderedStops: route.stopIds.map((id, idx) => ({
        id,
        name: stopMap[id]?.name || id,
        index: idx,
        isBoard: idx === fromIndex,
        isDest: idx === toIndex,
        isCurrent: idx === currentStopIdx,
      })),
    });
  }

  return matches;
}

function compareFastest(a, b) {
  if (a.totalJourneyMinutes !== b.totalJourneyMinutes) {
    return a.totalJourneyMinutes - b.totalJourneyMinutes;
  }
  if (a.estimatedFareLKR !== b.estimatedFareLKR) {
    return a.estimatedFareLKR - b.estimatedFareLKR;
  }
  if (a.crowdRank !== b.crowdRank) {
    return a.crowdRank - b.crowdRank;
  }
  return String(a.id).localeCompare(String(b.id));
}

function compareCheapest(a, b) {
  if (a.estimatedFareLKR !== b.estimatedFareLKR) {
    return a.estimatedFareLKR - b.estimatedFareLKR;
  }
  if (a.totalJourneyMinutes !== b.totalJourneyMinutes) {
    return a.totalJourneyMinutes - b.totalJourneyMinutes;
  }
  if (a.crowdRank !== b.crowdRank) {
    return a.crowdRank - b.crowdRank;
  }
  return String(a.id).localeCompare(String(b.id));
}

function compareLeastCrowded(a, b) {
  if (a.crowdRank !== b.crowdRank) {
    return a.crowdRank - b.crowdRank;
  }
  if (a.totalJourneyMinutes !== b.totalJourneyMinutes) {
    return a.totalJourneyMinutes - b.totalJourneyMinutes;
  }
  if (a.estimatedFareLKR !== b.estimatedFareLKR) {
    return a.estimatedFareLKR - b.estimatedFareLKR;
  }
  return String(a.id).localeCompare(String(b.id));
}

/**
 * Deterministic Smart Journey Recommendation Engine.
 */
export function analyzeJourneys(matches) {
  if (!Array.isArray(matches) || matches.length === 0) {
    return {
      recommendedBus: null,
      fastestBus: null,
      cheapestBus: null,
      leastCrowdedBus: null,
      timeSavedMinutes: 0,
      capacityWarning: false,
      reason: '',
      delayedBuses: [],
    };
  }

  const nonFullBuses = matches.filter((b) => b.crowdLevel !== 'Full');
  const eligiblePool = nonFullBuses.length > 0 ? nonFullBuses : matches;
  const capacityWarning = nonFullBuses.length === 0;

  const sortedForRec = [...eligiblePool].sort(compareFastest);
  const recommendedBus = sortedForRec[0];

  const allByFastest = [...matches].sort(compareFastest);
  const fastestBus = allByFastest[0];
  const cheapestBus = [...matches].sort(compareCheapest)[0];
  const leastCrowdedBus = [...matches].sort(compareLeastCrowded)[0];

  const nextAlternative =
    sortedForRec.find((b) => b.id !== recommendedBus.id) || null;

  const rawDiff = nextAlternative
    ? nextAlternative.totalJourneyMinutes - recommendedBus.totalJourneyMinutes
    : 0;
  const timeSavedMinutes = Math.max(0, rawDiff);

  let reason;
  if (capacityWarning) {
    reason =
      'All matching buses are currently reported as Full. This option has the shortest total estimated journey time, though boarding space may be limited.';
  } else if (!nextAlternative) {
    reason =
      'This is currently the only available direct bus matching your route.';
  } else if (timeSavedMinutes > 0) {
    reason = `This bus is recommended because it has the lowest total estimated journey time and can get you to your destination ${timeSavedMinutes} ${
      timeSavedMinutes === 1 ? 'minute' : 'minutes'
    } earlier than the next available alternative.`;
  } else {
    reason =
      'This bus is recommended based on the best combined balance of total journey time, LKR fare, and crowd comfort.';
  }

  const delayedBuses = matches.filter((b) => b.delayMinutes > 0);

  return {
    recommendedBus,
    fastestBus,
    cheapestBus,
    leastCrowdedBus,
    timeSavedMinutes,
    capacityWarning,
    reason,
    delayedBuses,
  };
}

export function formatTimeClock(timestampMs) {
  if (!Number.isFinite(timestampMs)) return '--:--';
  return new Date(timestampMs).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}
