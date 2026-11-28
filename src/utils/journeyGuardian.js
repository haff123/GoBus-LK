import { findMatchingBuses } from './transitEngine';

const MIN_MS = 60 * 1000;
export const ARRIVAL_MARGIN_THRESHOLD_MS = 5 * MIN_MS;
export const LEAVE_NOW_WINDOW_MS = 3 * MIN_MS;

/**
 * Formats a timestamp in Sri Lanka time (Asia/Colombo, UTC+05:30).
 */
export function formatColomboTime(tsMs) {
  if (!Number.isFinite(tsMs)) return '--:--';
  return new Intl.DateTimeFormat('en-LK', {
    timeZone: 'Asia/Colombo',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(tsMs));
}

export function formatColomboDateTime(tsMs) {
  if (!Number.isFinite(tsMs)) return '--';
  return new Intl.DateTimeFormat('en-LK', {
    timeZone: 'Asia/Colombo',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(tsMs));
}

/**
 * Parses a YYYY-MM-DD date and HH:mm time string in Asia/Colombo (+05:30).
 * Returns epoch milliseconds or null if invalid.
 */
export function parseColomboDeadlineMs(dateStr, timeStr) {
  if (typeof dateStr !== 'string' || typeof timeStr !== 'string') return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr.trim())) return null;
  if (!/^\d{2}:\d{2}$/.test(timeStr.trim())) return null;

  const iso = `${dateStr.trim()}T${timeStr.trim()}:00+05:30`;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : null;
}

/**
 * Returns { dateStr, timeStr } in Asia/Colombo for `nowMs + offsetMinutes`.
 */
export function getColomboDateTimeDefaults(offsetMinutes = 40, nowMs = Date.now()) {
  const target = new Date(nowMs + offsetMinutes * MIN_MS);
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Colombo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(target);

  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  const hour = map.hour === '24' ? '00' : map.hour;
  return {
    dateStr: `${map.year}-${map.month}-${map.day}`,
    timeStr: `${hour}:${map.minute}`,
  };
}

export function clampWalkMinutes(val, fallback = 3) {
  const num = Number(val);
  if (!Number.isFinite(num) || num < 0) return fallback;
  return Math.min(120, Math.round(num));
}

export function clampBufferMinutes(val, fallback = 2) {
  const num = Number(val);
  if (!Number.isFinite(num) || num < 0) return fallback;
  return Math.min(30, Math.round(num));
}

/**
 * Evaluates Smart Leave Now departure timing and status.
 */
export function evaluateDepartureStatus({
  estimatedBoardingMs,
  walkToStopMinutes = 3,
  safetyBufferMinutes = 2,
  nowMs = Date.now(),
}) {
  const walkMin = clampWalkMinutes(walkToStopMinutes, 3);
  const bufferMin = clampBufferMinutes(safetyBufferMinutes, 2);

  if (!Number.isFinite(estimatedBoardingMs) || !Number.isFinite(nowMs)) {
    return {
      recommendedDepartureMs: null,
      timeUntilDepartureMinutes: 0,
      departureStatus: 'Bus Unreachable',
      departureMessage: 'Boarding timestamp is unavailable.',
    };
  }

  const walkMs = walkMin * MIN_MS;
  const bufferMs = bufferMin * MIN_MS;
  const recommendedDepartureMs = estimatedBoardingMs - walkMs - bufferMs;
  const timeUntilDepartureMs = recommendedDepartureMs - nowMs;
  const timeUntilBoardingMs = estimatedBoardingMs - nowMs;
  const timeUntilDepartureMinutes = Math.round(timeUntilDepartureMs / MIN_MS);

  if (walkMs > timeUntilBoardingMs) {
    return {
      recommendedDepartureMs,
      timeUntilDepartureMinutes,
      departureStatus: 'Bus Unreachable',
      departureMessage:
        'You may miss this bus. Consider the next available option.',
    };
  }

  if (timeUntilDepartureMs < 0) {
    return {
      recommendedDepartureMs,
      timeUntilDepartureMinutes: 0,
      departureStatus: 'Boarding Risk',
      departureMessage:
        'You may reach this bus, but your boarding safety margin is insufficient.',
    };
  }

  if (timeUntilDepartureMs <= LEAVE_NOW_WINDOW_MS) {
    return {
      recommendedDepartureMs,
      timeUntilDepartureMinutes,
      departureStatus: 'Leave Now',
      departureMessage: 'Leave now to reach the bus stop on time.',
    };
  }

  return {
    recommendedDepartureMs,
    timeUntilDepartureMinutes,
    departureStatus: 'Leave Later',
    departureMessage: `Leave in approximately ${timeUntilDepartureMinutes} ${
      timeUntilDepartureMinutes === 1 ? 'minute' : 'minutes'
    }.`,
  };
}

/**
 * Evaluates Arrive Before / Student deadline status.
 */
export function evaluateDeadlineStatus({
  estimatedFinalArrivalMs,
  deadlineMs,
  marginThresholdMinutes = 5,
}) {
  if (!Number.isFinite(deadlineMs)) {
    return {
      deadlineMarginMinutes: null,
      deadlineStatus: 'Deadline not specified',
      deadlineMessage: 'No arrival deadline set.',
    };
  }

  if (!Number.isFinite(estimatedFinalArrivalMs)) {
    return {
      deadlineMarginMinutes: null,
      deadlineStatus: 'Expected late arrival',
      deadlineMessage: 'Unable to calculate arrival time.',
    };
  }

  const marginMs = deadlineMs - estimatedFinalArrivalMs;
  const marginMinutes = Math.round(marginMs / MIN_MS);

  if (marginMs < 0) {
    const lateBy = Math.abs(marginMinutes);
    return {
      deadlineMarginMinutes: marginMinutes,
      deadlineStatus: 'Expected late arrival',
      deadlineMessage: `This bus is estimated to arrive ${lateBy} ${
        lateBy === 1 ? 'minute' : 'minutes'
      } after your required time.`,
    };
  }

  if (marginMinutes <= marginThresholdMinutes) {
    return {
      deadlineMarginMinutes: marginMinutes,
      deadlineStatus: 'Tight arrival margin',
      deadlineMessage: `Estimated to arrive only ${marginMinutes} ${
        marginMinutes === 1 ? 'minute' : 'minutes'
      } before your deadline.`,
    };
  }

  return {
    deadlineMarginMinutes: marginMinutes,
    deadlineStatus: 'Within deadline',
    deadlineMessage: `Estimated to arrive ${marginMinutes} ${
      marginMinutes === 1 ? 'minute' : 'minutes'
    } before your deadline.`,
  };
}

function sortByPreference(preference) {
  return (a, b) => {
    if (preference === 'cheapest') {
      if (a.estimatedFareLKR !== b.estimatedFareLKR) {
        return a.estimatedFareLKR - b.estimatedFareLKR;
      }
      if (a.estimatedFinalArrivalMs !== b.estimatedFinalArrivalMs) {
        return a.estimatedFinalArrivalMs - b.estimatedFinalArrivalMs;
      }
    } else if (preference === 'least-crowded') {
      if (a.crowdRank !== b.crowdRank) {
        return a.crowdRank - b.crowdRank;
      }
      if (a.estimatedFinalArrivalMs !== b.estimatedFinalArrivalMs) {
        return a.estimatedFinalArrivalMs - b.estimatedFinalArrivalMs;
      }
      if (a.estimatedFareLKR !== b.estimatedFareLKR) {
        return a.estimatedFareLKR - b.estimatedFareLKR;
      }
    } else if (preference === 'max-margin') {
      const mA = a.deadlineMarginMinutes ?? -Infinity;
      const mB = b.deadlineMarginMinutes ?? -Infinity;
      if (mA !== mB) return mB - mA;
      if (a.estimatedFinalArrivalMs !== b.estimatedFinalArrivalMs) {
        return a.estimatedFinalArrivalMs - b.estimatedFinalArrivalMs;
      }
    } else {
      // fastest (default)
      if (a.estimatedFinalArrivalMs !== b.estimatedFinalArrivalMs) {
        return a.estimatedFinalArrivalMs - b.estimatedFinalArrivalMs;
      }
      if (a.estimatedFareLKR !== b.estimatedFareLKR) {
        return a.estimatedFareLKR - b.estimatedFareLKR;
      }
    }

    if (a.crowdRank !== b.crowdRank) return a.crowdRank - b.crowdRank;
    return String(a.id).localeCompare(String(b.id));
  };
}

/**
 * Main Journey Guardian evaluation engine.
 * Consumes findMatchingBuses() from transitEngine.js without duplicating ETA/fare logic.
 */
export function evaluateJourneyGuardian({
  buses = [],
  fromStopId = '',
  toStopId = '',
  nowMs = Date.now(),
  walkToStopMinutes = 3,
  walkFromDestMinutes = 0,
  safetyBufferMinutes = 2,
  arriveBeforeEnabled = false,
  deadlineMs = null,
  studentMode = false,
  activityStartMs = null,
  earlyArrivalMarginMinutes = 10,
  budgetEnabled = false,
  maxBudgetLKR = null,
  preference = 'fastest',
  monitoredBusId = null,
  isMonitoring = false,
}) {
  const safeNow = Number.isFinite(nowMs) ? nowMs : Date.now();
  const walkTo = clampWalkMinutes(walkToStopMinutes, 3);
  const walkFrom = clampWalkMinutes(walkFromDestMinutes, 0);
  const buffer = clampBufferMinutes(safetyBufferMinutes, 2);

  // Effective arrival deadline
  let effectiveDeadlineMs = null;
  let deadlineError = '';

  if (studentMode) {
    if (Number.isFinite(activityStartMs)) {
      const margin = clampBufferMinutes(earlyArrivalMarginMinutes, 10);
      effectiveDeadlineMs = activityStartMs - margin * MIN_MS;
    } else {
      deadlineError = 'Please enter a valid academic activity date and time.';
    }
  } else if (arriveBeforeEnabled) {
    if (Number.isFinite(deadlineMs)) {
      effectiveDeadlineMs = deadlineMs;
    } else {
      deadlineError = 'Please enter a valid arrival deadline date and time.';
    }
  }

  const deadlineInPast =
    effectiveDeadlineMs !== null && effectiveDeadlineMs < safeNow;

  // Budget validation (0 is treated as explicit zero constraint)
  let effectiveBudget = null;
  let budgetError = '';
  if (budgetEnabled) {
    const parsed = Number(maxBudgetLKR);
    if (
      maxBudgetLKR === '' ||
      maxBudgetLKR === null ||
      maxBudgetLKR === undefined ||
      !Number.isFinite(parsed) ||
      parsed < 0
    ) {
      budgetError = 'Please enter a valid non-negative maximum budget in LKR.';
    } else {
      effectiveBudget = parsed;
    }
  }

  const matching = findMatchingBuses(buses, fromStopId, toStopId, safeNow);

  const eligibleJourneys = [];
  const ineligibleJourneys = [];

  for (const journey of matching) {
    const departure = evaluateDepartureStatus({
      estimatedBoardingMs: journey.estimatedBoardingMs,
      walkToStopMinutes: walkTo,
      safetyBufferMinutes: buffer,
      nowMs: safeNow,
    });

    const estimatedFinalArrivalMs =
      journey.estimatedDestinationArrivalMs + walkFrom * MIN_MS;
    const totalDoorToDoorMinutes = Math.max(
      1,
      Math.round((estimatedFinalArrivalMs - safeNow) / MIN_MS)
    );

    const deadline = evaluateDeadlineStatus({
      estimatedFinalArrivalMs,
      deadlineMs: effectiveDeadlineMs,
    });

    const withinBudget =
      effectiveBudget === null || journey.estimatedFareLKR <= effectiveBudget;
    const budgetRemainingLKR =
      effectiveBudget !== null ? effectiveBudget - journey.estimatedFareLKR : null;

    const reasons = [];
    if (departure.departureStatus === 'Bus Unreachable') {
      reasons.push(
        `Unreachable with ${walkTo} min walk to stop.`
      );
    }
    if (
      effectiveDeadlineMs !== null &&
      deadline.deadlineMarginMinutes !== null &&
      deadline.deadlineMarginMinutes < 0
    ) {
      reasons.push(
        `Misses deadline by ${Math.abs(deadline.deadlineMarginMinutes)} min.`
      );
    }
    if (!withinBudget) {
      reasons.push(
        `Exceeds LKR ${effectiveBudget} budget (fare LKR ${journey.estimatedFareLKR}).`
      );
    }

    const enriched = {
      ...journey,
      ...departure,
      ...deadline,
      estimatedFinalArrivalMs,
      totalDoorToDoorMinutes,
      withinBudget,
      budgetRemainingLKR,
      isEligible: reasons.length === 0,
      ineligibilityReasons: reasons,
    };

    if (enriched.isEligible) {
      eligibleJourneys.push(enriched);
    } else {
      ineligibleJourneys.push(enriched);
    }
  }

  // Prioritize non-Full buses among eligible journeys
  const nonFullEligible = eligibleJourneys.filter((j) => j.crowdLevel !== 'Full');
  const pool = nonFullEligible.length > 0 ? nonFullEligible : eligibleJourneys;
  const capacityWarning =
    eligibleJourneys.length > 0 && nonFullEligible.length === 0;

  const sortedPool = [...pool].sort(sortByPreference(preference));
  const sortedAllEligible = [...eligibleJourneys].sort(sortByPreference(preference));
  const sortedIneligible = [...ineligibleJourneys].sort(
    (a, b) => a.estimatedFinalArrivalMs - b.estimatedFinalArrivalMs
  );

  const recommendedJourney = sortedPool[0] || null;
  const alternativeJourneys = recommendedJourney
    ? sortedAllEligible.filter((j) => j.id !== recommendedJourney.id)
    : [];

  const nextSuitable = sortedPool[1] || null;
  const timeSavedMinutes =
    recommendedJourney && nextSuitable
      ? Math.max(
          0,
          Math.round(
            (nextSuitable.estimatedFinalArrivalMs -
              recommendedJourney.estimatedFinalArrivalMs) /
              MIN_MS
          )
        )
      : 0;

  // Monitored journey evaluation & disruption detection
  let monitoredJourney = null;
  let monitoredRawBus = null;
  let disruptionDetected = false;
  let disruptionReasons = [];
  let betterAlternative = null;
  let arrivalImprovementVsMonitored = 0;
  let fareSavingsVsMonitored = 0;

  if (isMonitoring && monitoredBusId) {
    monitoredRawBus = buses.find((b) => b.id === monitoredBusId) || null;
    monitoredJourney =
      eligibleJourneys.find((j) => j.id === monitoredBusId) ||
      ineligibleJourneys.find((j) => j.id === monitoredBusId) ||
      null;

    if (!monitoredRawBus) {
      disruptionDetected = true;
      disruptionReasons.push('Selected bus record is no longer available.');
    } else if (monitoredRawBus.status === 'Cancelled') {
      disruptionDetected = true;
      disruptionReasons.push(`${monitoredRawBus.name} has been cancelled.`);
    } else if (monitoredRawBus.status === 'Completed') {
      disruptionDetected = true;
      disruptionReasons.push(`${monitoredRawBus.name} has already completed its trip.`);
    } else if (!monitoredJourney) {
      disruptionDetected = true;
      disruptionReasons.push(
        `${monitoredRawBus.name} is no longer available at your boarding stop.`
      );
    } else {
      if (!monitoredJourney.isEligible) {
        disruptionDetected = true;
        disruptionReasons.push(...monitoredJourney.ineligibilityReasons);
      }
      if (monitoredJourney.crowdLevel === 'Full' && nonFullEligible.length > 0) {
        disruptionDetected = true;
        disruptionReasons.push(`${monitoredJourney.name} is now reported as Full.`);
      }
      if ((monitoredJourney.delayMinutes || 0) > 0) {
        disruptionReasons.push(
          `${monitoredJourney.name} reported a ${monitoredJourney.delayMinutes}-minute delay.`
        );
      }
    }

    if (
      recommendedJourney &&
      recommendedJourney.id !== monitoredBusId &&
      (disruptionDetected ||
        (monitoredJourney &&
          recommendedJourney.estimatedFinalArrivalMs <
            monitoredJourney.estimatedFinalArrivalMs - 2 * MIN_MS))
    ) {
      betterAlternative = recommendedJourney;
      if (monitoredJourney) {
        arrivalImprovementVsMonitored = Math.max(
          0,
          Math.round(
            (monitoredJourney.estimatedFinalArrivalMs -
              recommendedJourney.estimatedFinalArrivalMs) /
              MIN_MS
          )
        );
        fareSavingsVsMonitored =
          monitoredJourney.estimatedFareLKR - recommendedJourney.estimatedFareLKR;
      }
    }
  }

  // Derive Guardian Status
  let guardianStatus = 'Monitoring Stopped';
  if (isMonitoring) {
    if (eligibleJourneys.length === 0) {
      guardianStatus = 'No Suitable Alternative';
    } else if (disruptionDetected && betterAlternative) {
      guardianStatus = 'Alternative Available';
    } else if (disruptionDetected) {
      guardianStatus = 'Journey Disrupted';
    } else if (
      monitoredJourney?.deadlineStatus === 'Tight arrival margin' ||
      recommendedJourney?.deadlineStatus === 'Tight arrival margin'
    ) {
      guardianStatus = 'Deadline Risk';
    } else if (
      monitoredJourney?.departureStatus === 'Boarding Risk' ||
      recommendedJourney?.departureStatus === 'Boarding Risk'
    ) {
      guardianStatus = 'Boarding Risk';
    } else if (
      monitoredJourney?.departureStatus === 'Leave Now' ||
      recommendedJourney?.departureStatus === 'Leave Now'
    ) {
      guardianStatus = 'Leave Soon';
    } else {
      guardianStatus = 'On Track';
    }
  }

  // Human-readable recommendation explanation
  let recommendationReason;
  if (!recommendedJourney) {
    recommendationReason =
      matching.length === 0
        ? 'No direct buses are currently available for this route.'
        : 'No available bus meets all your journey requirements.';
  } else if (capacityWarning) {
    recommendationReason =
      'Only Full buses meet your constraints right now. Boarding is not guaranteed.';
  } else if (disruptionDetected && monitoredRawBus && recommendedJourney.id !== monitoredBusId) {
    recommendationReason = `The previous bus (${monitoredRawBus.name}) is disrupted or no longer meets your constraints. ${recommendedJourney.name} is now recommended.`;
  } else if (timeSavedMinutes > 0) {
    recommendationReason = `This bus meets your requirements and is estimated to arrive ${timeSavedMinutes} ${
      timeSavedMinutes === 1 ? 'minute' : 'minutes'
    } earlier than the next suitable alternative.`;
  } else if (eligibleJourneys.length === 1) {
    recommendationReason = 'Only one suitable journey is currently available.';
  } else {
    recommendationReason =
      'This bus meets your arrival deadline, budget, and comfort preferences.';
  }

  // In-app alerts
  const alerts = [];
  const activeTarget = monitoredJourney || recommendedJourney;

  if (isMonitoring && monitoredRawBus?.status === 'Cancelled') {
    alerts.push({
      id: `cancelled-${monitoredRawBus.id}`,
      severity: 'error',
      title: 'Selected bus cancelled',
      description: `${monitoredRawBus.name} has been cancelled.`,
      relatedBusId: monitoredRawBus.id,
      timestamp: safeNow,
    });
  }

  if (activeTarget && (activeTarget.delayMinutes || 0) > 0) {
    alerts.push({
      id: `delay-${activeTarget.id}-${activeTarget.delayMinutes}`,
      severity: 'warning',
      title: 'Bus delay reported',
      description: `${activeTarget.name} has reported a ${activeTarget.delayMinutes}-minute delay.`,
      relatedBusId: activeTarget.id,
      timestamp: safeNow,
    });
  }

  if (betterAlternative) {
    alerts.push({
      id: `alt-${betterAlternative.id}-${monitoredBusId}`,
      severity: 'info',
      title: 'Suitable alternative available',
      description: `${betterAlternative.name} meets your journey constraints${
        arrivalImprovementVsMonitored > 0
          ? ` and arrives ${arrivalImprovementVsMonitored} min earlier`
          : ''
      }.`,
      relatedBusId: betterAlternative.id,
      timestamp: safeNow,
    });
  }

  if (activeTarget && activeTarget.departureStatus === 'Leave Now') {
    alerts.push({
      id: `leave-now-${activeTarget.id}`,
      severity: 'warning',
      title: 'Leave now for your bus',
      description: `Leave now to maintain your ${buffer}-minute boarding buffer for ${activeTarget.name}.`,
      relatedBusId: activeTarget.id,
      timestamp: safeNow,
    });
  }

  if (activeTarget && activeTarget.freshness?.status === 'Stale update') {
    alerts.push({
      id: `stale-${activeTarget.id}`,
      severity: 'warning',
      title: 'Stale bus information',
      description: `${activeTarget.name} has not been updated recently.`,
      relatedBusId: activeTarget.id,
      timestamp: safeNow,
    });
  }

  if (
    effectiveBudget !== null &&
    matching.length > 0 &&
    eligibleJourneys.length === 0 &&
    matching.every((j) => j.estimatedFareLKR > effectiveBudget)
  ) {
    alerts.push({
      id: `budget-none-${effectiveBudget}`,
      severity: 'error',
      title: 'No buses within budget',
      description: `No available bus satisfies your LKR ${effectiveBudget} travel budget.`,
      relatedBusId: null,
      timestamp: safeNow,
    });
  }

  return {
    effectiveDeadlineMs,
    deadlineInPast,
    deadlineError,
    effectiveBudget,
    budgetError,
    eligibleJourneys: sortedAllEligible,
    ineligibleJourneys: sortedIneligible,
    recommendedJourney,
    alternativeJourneys,
    capacityWarning,
    timeSavedMinutes,
    recommendationReason,
    guardianStatus,
    monitoredJourney,
    disruptionDetected,
    disruptionReasons,
    betterAlternative,
    arrivalImprovementVsMonitored,
    fareSavingsVsMonitored,
    alerts,
  };
}
