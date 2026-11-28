import { BUS_STOPS, STOP_MAP } from '../data/busData';
import { analyzeJourneys, findMatchingBuses, formatTimeClock } from './transitEngine';

export const WELCOME_MESSAGE =
  "Hello! I'm your GoBus Journey Assistant. I can help you find buses, compare journey times, check fares and identify delays.";

export const SUGGESTED_QUESTIONS = [
  'How can I travel from Kalmunai to Oluvil?',
  'What is the fastest available bus?',
  'Find the cheapest bus.',
  'Are there any delayed buses?',
  'Which bus is less crowded?',
  'When will the next bus arrive?',
];

/**
 * Extracts ordered stop IDs mentioned in natural-language text.
 */
export function extractStopsFromQuery(query) {
  if (!query || typeof query !== 'string') return [];
  const lower = query.toLowerCase();

  const found = [];
  for (const stop of BUS_STOPS) {
    const idx = lower.indexOf(stop.name.toLowerCase());
    if (idx !== -1) {
      found.push({ id: stop.id, index: idx });
    }
  }

  found.sort((a, b) => a.index - b.index);
  return found.map((item) => item.id);
}

export function detectIntent(query) {
  const lower = (query || '').toLowerCase();
  if (/(delay|late|behind schedule)/.test(lower)) return 'delay';
  if (/(cheap|lowest fare|price|cost|fare|lkr)/.test(lower)) return 'cheapest';
  if (/(crowd|less crowded|fewer passengers|empty|seat|comfort)/.test(lower)) {
    return 'least_crowded';
  }
  if (/(fastest|quickest|soonest|best bus|recommend)/.test(lower)) return 'fastest';
  if (/(when|arrive|arrival|next bus|wait|eta)/.test(lower)) return 'arrival';
  if (/(from|to|travel|go|bus|route|find)/.test(lower)) return 'journey_search';
  return 'unknown';
}

/**
 * Deterministic rule-based assistant using live BusContext data and transitEngine.
 * Never invents schedules, fares, registrations, or durations.
 */
export function runRuleBasedAssistant(
  query,
  { buses = [], fromStopId = '', toStopId = '', nowMs = Date.now() } = {}
) {
  const trimmed = (query || '').trim();
  if (!trimmed) {
    return {
      text: 'Please type a travel question, such as "How can I travel from Kalmunai to Oluvil?"',
      intent: 'clarification',
      mode: 'rule-based',
      actionRoute: null,
    };
  }

  const intent = detectIntent(trimmed);
  const mentionedStops = extractStopsFromQuery(trimmed);

  let effectiveFrom = mentionedStops[0] || '';
  let effectiveTo = mentionedStops[1] || '';

  // Use dashboard context if the user did not specify both stops in the message
  if (mentionedStops.length === 0 && fromStopId && toStopId) {
    effectiveFrom = fromStopId;
    effectiveTo = toStopId;
  } else if (mentionedStops.length === 1 && fromStopId && toStopId) {
    if (mentionedStops[0] !== fromStopId) {
      effectiveFrom = fromStopId;
      effectiveTo = mentionedStops[0];
    } else {
      effectiveFrom = fromStopId;
      effectiveTo = toStopId;
    }
  }

  // Global delay check if no route is selected
  if (intent === 'delay' && (!effectiveFrom || !effectiveTo)) {
    const delayed = buses.filter(
      (b) =>
        b.status !== 'Completed' &&
        b.status !== 'Cancelled' &&
        (b.delayMinutes || 0) > 0
    );
    if (delayed.length === 0) {
      return {
        text: 'There are currently no delayed buses reported in the demonstration dataset.',
        intent,
        mode: 'rule-based',
        actionRoute: null,
      };
    }
    const list = delayed
      .map(
        (b) =>
          `${b.name} (${b.registrationNumber}) is delayed by ${b.delayMinutes} min`
      )
      .join('; ');
    return {
      text: `Currently reported delays: ${list}.`,
      intent,
      mode: 'rule-based',
      actionRoute: null,
    };
  }

  if (intent === 'unknown' && mentionedStops.length < 2) {
    return {
      text: 'I can help you find direct buses, check fastest or cheapest options, inspect crowd levels, and check delays along our Eastern Province stops (e.g., Kalmunai to Oluvil, Batticaloa to Akkaraipattu).',
      intent: 'unsupported',
      mode: 'rule-based',
      actionRoute: null,
    };
  }

  if (!effectiveFrom || !effectiveTo || effectiveFrom === effectiveTo) {
    return {
      text: 'Please specify both a valid starting stop and a different destination (for example: "How can I travel from Kalmunai to Oluvil?").',
      intent: 'clarification',
      mode: 'rule-based',
      actionRoute: null,
    };
  }

  const fromName = STOP_MAP[effectiveFrom]?.name || effectiveFrom;
  const toName = STOP_MAP[effectiveTo]?.name || effectiveTo;
  const matches = findMatchingBuses(buses, effectiveFrom, effectiveTo, nowMs);
  const actionRoute = `/find-bus?from=${encodeURIComponent(
    effectiveFrom
  )}&to=${encodeURIComponent(effectiveTo)}`;

  if (matches.length === 0) {
    return {
      text: `No active or scheduled direct buses were found from ${fromName} to ${toName} right now.`,
      intent,
      mode: 'rule-based',
      actionRoute,
    };
  }

  const analysis = analyzeJourneys(matches);
  const { recommendedBus, cheapestBus, leastCrowdedBus, delayedBuses, timeSavedMinutes } =
    analysis;

  if (intent === 'delay') {
    if (delayedBuses.length === 0) {
      return {
        text: `Good news: all ${matches.length} matching buses from ${fromName} to ${toName} are currently On Time. ${recommendedBus.name} is recommended (${recommendedBus.totalJourneyMinutes} min total, LKR ${recommendedBus.estimatedFareLKR}).`,
        intent,
        mode: 'rule-based',
        actionRoute,
      };
    }
    const delayText = delayedBuses
      .map((b) => `${b.name} has a ${b.delayMinutes}-minute delay`)
      .join(', ');
    return {
      text: `Delay update for ${fromName} → ${toName}: ${delayText}. Recommended option: ${recommendedBus.name} (${recommendedBus.totalJourneyMinutes} min total, LKR ${recommendedBus.estimatedFareLKR}).`,
      intent,
      mode: 'rule-based',
      actionRoute,
    };
  }

  if (intent === 'cheapest' && cheapestBus) {
    return {
      text: `The cheapest bus from ${fromName} to ${toName} is ${cheapestBus.name} (${cheapestBus.registrationNumber}) at LKR ${cheapestBus.estimatedFareLKR}, arriving in ${cheapestBus.remainingWaitMinutes} min (${cheapestBus.totalJourneyMinutes} min total, ${cheapestBus.crowdLevel} crowd).`,
      intent,
      mode: 'rule-based',
      actionRoute,
    };
  }

  if (intent === 'least_crowded' && leastCrowdedBus) {
    return {
      text: `The least crowded option from ${fromName} to ${toName} is ${leastCrowdedBus.name} (${leastCrowdedBus.registrationNumber}) with ${leastCrowdedBus.crowdLevel} crowd level, arriving in ${leastCrowdedBus.remainingWaitMinutes} min (LKR ${leastCrowdedBus.estimatedFareLKR}).`,
      intent,
      mode: 'rule-based',
      actionRoute,
    };
  }

  if (intent === 'arrival') {
    const earliest = [...matches].sort(
      (a, b) => a.adjustedArrivalMs - b.adjustedArrivalMs
    )[0];
    return {
      text: `The next bus from ${fromName} to ${toName} is ${earliest.name} (${earliest.registrationNumber}), estimated to arrive at ${formatTimeClock(
        earliest.adjustedArrivalMs
      )} (in ${earliest.remainingWaitMinutes} min).`,
      intent,
      mode: 'rule-based',
      actionRoute,
    };
  }

  // Default: fastest / journey_search
  const savedNote =
    timeSavedMinutes > 0
      ? ` It saves ${timeSavedMinutes} min compared to the next alternative.`
      : '';

  return {
    text: `For ${fromName} → ${toName}, ${recommendedBus.name} (${recommendedBus.registrationNumber}) is recommended: wait ${recommendedBus.remainingWaitMinutes} min, travel ${recommendedBus.estimatedTravelMinutes} min (${recommendedBus.totalJourneyMinutes} min total), fare LKR ${recommendedBus.estimatedFareLKR}, ${recommendedBus.crowdLevel} crowd.${savedNote}`,
    intent,
    mode: 'rule-based',
    actionRoute,
  };
}

