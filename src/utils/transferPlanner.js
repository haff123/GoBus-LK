import { BUS_STOPS, ROUTE_MAP, STOP_MAP } from '../data/busData';
import { findMatchingBuses } from './transitEngine';

const MIN_MS = 60 * 1000;
export const DEFAULT_TRANSFER_BUFFER_MINUTES = 5;

function findSegmentCandidates(buses, fromStopId, toStopId, atTimeMs) {
  return findMatchingBuses(buses, fromStopId, toStopId, atTimeMs);
}

/**
 * Time-dependent multi-bus journey planner (direct + 1-transfer).
 * Reuses findMatchingBuses() so ETA, delay, and fare logic are never duplicated.
 */
export function planMultiBusJourneys({
  buses = [],
  fromStopId = '',
  toStopId = '',
  nowMs = Date.now(),
  maxTransfers = 1,
  minTransferBufferMinutes = DEFAULT_TRANSFER_BUFFER_MINUTES,
  maxBudgetLKR = null,
  deadlineMs = null,
  preference = 'fastest',
  boardedLeg = null,
}) {
  if (!fromStopId || !toStopId || fromStopId === toStopId) {
    return { directJourneys: [], transferJourneys: [], allJourneys: [], missedConnections: [] };
  }
  if (!STOP_MAP[fromStopId] || !STOP_MAP[toStopId]) {
    return { directJourneys: [], transferJourneys: [], allJourneys: [], missedConnections: [] };
  }

  const safeNow = Number.isFinite(nowMs) ? nowMs : Date.now();
  const bufferMin = Math.max(0, Math.round(Number(minTransferBufferMinutes) || 0));
  const bufferMs = bufferMin * MIN_MS;

  // If passenger already boarded leg 1, plan leg 2 from leg 1's destination
  if (boardedLeg && boardedLeg.toStopId && boardedLeg.arrivalMs) {
    const leg2Pool = findSegmentCandidates(
      buses,
      boardedLeg.toStopId,
      toStopId,
      boardedLeg.arrivalMs + bufferMs
    ).filter((b) => b.id !== boardedLeg.busId);

    const continued = leg2Pool
      .map((leg2) => {
        const transferWaitMinutes = Math.max(
          0,
          Math.round((leg2.estimatedBoardingMs - boardedLeg.arrivalMs) / MIN_MS)
        );
        const totalFareLKR = (boardedLeg.fareLKR || 0) + leg2.estimatedFareLKR;
        const totalJourneyMinutes = Math.max(
          1,
          Math.round((leg2.estimatedDestinationArrivalMs - safeNow) / MIN_MS)
        );
        const withinBudget = maxBudgetLKR === null || totalFareLKR <= maxBudgetLKR;
        const meetsDeadline =
          deadlineMs === null || leg2.estimatedDestinationArrivalMs <= deadlineMs;

        return {
          id: `transfer-cont-${boardedLeg.busId}-${leg2.id}`,
          transfers: 1,
          legs: [
            { ...boardedLeg, isBoarded: true },
            { ...leg2, isBoarded: false },
          ],
          transferStopId: boardedLeg.toStopId,
          transferStopName: STOP_MAP[boardedLeg.toStopId]?.name || boardedLeg.toStopId,
          transferWaitMinutes,
          firstBusFareLKR: boardedLeg.fareLKR || 0,
          connectingBusFareLKR: leg2.estimatedFareLKR,
          totalFareLKR,
          estimatedFinalArrivalMs: leg2.estimatedDestinationArrivalMs,
          totalJourneyMinutes,
          maxCrowdRank: Math.max(boardedLeg.crowdRank || 1, leg2.crowdRank),
          withinBudget,
          meetsDeadline,
          isEligible: withinBudget && meetsDeadline,
        };
      })
      .filter((j) => j.isEligible);

    return {
      directJourneys: [],
      transferJourneys: continued,
      allJourneys: continued,
      missedConnections: [],
    };
  }

  // 1. Direct journeys
  const directMatches = findSegmentCandidates(buses, fromStopId, toStopId, safeNow);
  const directJourneys = directMatches.map((bus) => {
    const withinBudget = maxBudgetLKR === null || bus.estimatedFareLKR <= maxBudgetLKR;
    const meetsDeadline =
      deadlineMs === null || bus.estimatedDestinationArrivalMs <= deadlineMs;

    return {
      id: `direct-${bus.id}`,
      transfers: 0,
      legs: [bus],
      transferStopId: null,
      transferStopName: null,
      transferWaitMinutes: 0,
      firstBusFareLKR: bus.estimatedFareLKR,
      connectingBusFareLKR: 0,
      totalFareLKR: bus.estimatedFareLKR,
      estimatedFinalArrivalMs: bus.estimatedDestinationArrivalMs,
      totalJourneyMinutes: bus.totalJourneyMinutes,
      maxCrowdRank: bus.crowdRank,
      withinBudget,
      meetsDeadline,
      isEligible: withinBudget && meetsDeadline,
    };
  });

  // 2. One-transfer journeys
  const transferJourneys = [];
  const missedConnections = [];

  if (maxTransfers >= 1) {
    for (const midStop of BUS_STOPS) {
      if (midStop.id === fromStopId || midStop.id === toStopId) continue;

      const leg1Candidates = findSegmentCandidates(buses, fromStopId, midStop.id, safeNow);
      if (leg1Candidates.length === 0) continue;

      for (const leg1 of leg1Candidates) {
        const earliestConnectMs = leg1.estimatedDestinationArrivalMs + bufferMs;

        // Inspect all buses from midStop -> toStopId starting from safeNow to detect missed connections
        const allLeg2FromNow = findSegmentCandidates(buses, midStop.id, toStopId, safeNow);

        for (const leg2 of allLeg2FromNow) {
          if (leg2.id === leg1.id) continue; // Prevent repeating same bus trip

          // Prevent circular route overlap
          const route2 = ROUTE_MAP[leg2.routeId];
          if (route2 && leg2.estimatedBoardingMs < earliestConnectMs) {
            if ((leg1.delayMinutes || 0) > 0) {
              missedConnections.push({
                firstBusName: leg1.name,
                secondBusName: leg2.name,
                transferStopName: midStop.name,
                arrivesAtTransferMs: leg1.estimatedDestinationArrivalMs,
                connectingDepartsMs: leg2.estimatedBoardingMs,
              });
            }
            continue;
          }

          if (leg2.estimatedBoardingMs < earliestConnectMs) continue;

          const transferWaitMinutes = Math.max(
            0,
            Math.round(
              (leg2.estimatedBoardingMs - leg1.estimatedDestinationArrivalMs) / MIN_MS
            )
          );
          const totalFareLKR = leg1.estimatedFareLKR + leg2.estimatedFareLKR;
          const totalJourneyMinutes = Math.max(
            1,
            Math.round((leg2.estimatedDestinationArrivalMs - safeNow) / MIN_MS)
          );
          const withinBudget = maxBudgetLKR === null || totalFareLKR <= maxBudgetLKR;
          const meetsDeadline =
            deadlineMs === null || leg2.estimatedDestinationArrivalMs <= deadlineMs;

          transferJourneys.push({
            id: `transfer-${leg1.id}-${midStop.id}-${leg2.id}`,
            transfers: 1,
            legs: [leg1, leg2],
            transferStopId: midStop.id,
            transferStopName: midStop.name,
            transferWaitMinutes,
            firstBusFareLKR: leg1.estimatedFareLKR,
            connectingBusFareLKR: leg2.estimatedFareLKR,
            totalFareLKR,
            estimatedFinalArrivalMs: leg2.estimatedDestinationArrivalMs,
            totalJourneyMinutes,
            maxCrowdRank: Math.max(leg1.crowdRank, leg2.crowdRank),
            withinBudget,
            meetsDeadline,
            isEligible: withinBudget && meetsDeadline,
          });
        }
      }
    }
  }

  const eligibleFilter = (j) => j.isEligible;
  const sortFn = (a, b) => {
    if (preference === 'cheapest') {
      if (a.totalFareLKR !== b.totalFareLKR) return a.totalFareLKR - b.totalFareLKR;
      if (a.totalJourneyMinutes !== b.totalJourneyMinutes) {
        return a.totalJourneyMinutes - b.totalJourneyMinutes;
      }
    } else if (preference === 'fewest-transfers') {
      if (a.transfers !== b.transfers) return a.transfers - b.transfers;
      if (a.totalJourneyMinutes !== b.totalJourneyMinutes) {
        return a.totalJourneyMinutes - b.totalJourneyMinutes;
      }
    } else if (preference === 'least-crowded') {
      if (a.maxCrowdRank !== b.maxCrowdRank) return a.maxCrowdRank - b.maxCrowdRank;
      if (a.totalJourneyMinutes !== b.totalJourneyMinutes) {
        return a.totalJourneyMinutes - b.totalJourneyMinutes;
      }
    } else {
      // fastest
      if (a.totalJourneyMinutes !== b.totalJourneyMinutes) {
        return a.totalJourneyMinutes - b.totalJourneyMinutes;
      }
      if (a.transfers !== b.transfers) return a.transfers - b.transfers;
      if (a.totalFareLKR !== b.totalFareLKR) return a.totalFareLKR - b.totalFareLKR;
    }
    return a.id.localeCompare(b.id);
  };

  const eligibleDirect = directJourneys.filter(eligibleFilter).sort(sortFn);
  const eligibleTransfer = transferJourneys.filter(eligibleFilter).sort(sortFn);
  const allJourneys = [...eligibleDirect, ...eligibleTransfer].sort(sortFn);

  return {
    directJourneys: eligibleDirect,
    transferJourneys: eligibleTransfer,
    allJourneys,
    missedConnections,
  };
}

