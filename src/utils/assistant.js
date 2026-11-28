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

const STOP_ALIASES = [
  { id: 'batticaloa', terms: ['batticaloa', 'மட்டக்களப்பு', 'මඩකලපුව'] },
  { id: 'kattankudy', terms: ['kattankudy', 'காத்தான்குடி', 'කාත්තන්කුඩි'] },
  { id: 'kaluwanchikudy', terms: ['kaluwanchikudy', 'களுவாஞ்சிக்குடி'] },
  { id: 'kalmunai', terms: ['kalmunai', 'கல்முனை', 'කල්මුණේ', 'කල්මුනේ'] },
  { id: 'sainthamaruthu', terms: ['sainthamaruthu', 'சாய்ந்தமருது'] },
  { id: 'karaitivu', terms: ['karaitivu', 'காரைதீவு'] },
  { id: 'sammanthurai', terms: ['sammanthurai', 'சம்மாந்துறை', 'සම්මන්තුරේ'] },
  { id: 'nintavur', terms: ['nintavur', 'நிந்தவூர்'] },
  { id: 'oluvil', terms: ['oluvil', 'ஒலுவில்', 'ஒலுவிலு', 'ඔලුවිල්'] },
  { id: 'addalaichenai', terms: ['addalaichenai', 'அட்டாளைச்சேனை'] },
  { id: 'akkaraipattu', terms: ['akkaraipattu', 'அக்கரைப்பற்று', 'අක්කරපත්තුව'] },
];

export function detectQueryLanguage(query) {
  if (/[\u0B80-\u0BFF]/.test(query || '')) return 'ta';
  if (/[\u0D80-\u0DFF]/.test(query || '')) return 'si';
  return 'en';
}

/**
 * Extracts ordered stop IDs mentioned in natural-language text (English, Tamil, Sinhala).
 */
export function extractStopsFromQuery(query) {
  if (!query || typeof query !== 'string') return [];
  const lower = query.toLowerCase().replace(/[?,!.;:]+/g, ' ');

  const found = [];
  for (const entry of STOP_ALIASES) {
    let bestIdx = -1;
    for (const term of entry.terms) {
      const idx = lower.indexOf(term.toLowerCase());
      if (idx !== -1 && (bestIdx === -1 || idx < bestIdx)) {
        bestIdx = idx;
      }
    }
    if (bestIdx !== -1) {
      found.push({ id: entry.id, index: bestIdx });
    }
  }

  found.sort((a, b) => a.index - b.index);
  return found.map((item) => item.id);
}

const STOP_NAME_SET = new Set(BUS_STOPS.map((s) => s.name.toLowerCase()));
const NON_STOP_PHRASE_TOKENS = new Set([
  'my',
  'the',
  'a',
  'an',
  'fastest',
  'cheapest',
  'next',
  'bus',
  'buses',
  'work',
  'campus',
  'university',
  'home',
  'school',
  'get',
  'arrive',
  'travel',
  'go',
]);

/**
 * Detects explicit "from X" or "to Y" place names that are not in BUS_STOPS.
 */
export function findUnsupportedLocationMention(query) {
  if (!query || typeof query !== 'string') return null;
  const cleaned = query.replace(/[?,!.;:]+/g, ' ').replace(/\s+/g, ' ').trim();
  const matches = [...cleaned.matchAll(/\b(?:from|to)\s+([A-Za-z]+)/gi)];

  for (const m of matches) {
    const candidate = m[1];
    const lower = candidate.toLowerCase();
    if (!STOP_NAME_SET.has(lower) && !NON_STOP_PHRASE_TOKENS.has(lower)) {
      return candidate;
    }
  }
  return null;
}

export function detectIntent(query) {
  const lower = (query || '').toLowerCase();
  if (/(leave home|when should i leave|arrive before|deadline|lecture|exam|budget|under rs|under lkr)/.test(lower)) {
    return 'journey_guardian';
  }
  if (/(delay|late|behind schedule|தாமதம்|ප්‍රමාද)/.test(lower)) return 'delay';
  if (/(cheap|lowest fare|price|cost|fare|lkr|கட்டணம்|மலிவான|මිල|අඩුම)/.test(lower)) return 'cheapest';
  if (/(crowd|less crowded|fewer passengers|empty|seat|comfort|கூட்டம்|සෙනඟ)/.test(lower)) {
    return 'least_crowded';
  }
  if (/(fastest|quickest|soonest|best bus|recommend|விரைவான|வேகமான|වේගවත්)/.test(lower)) return 'fastest';
  if (/(when|arrive|arrival|next bus|wait|eta|எப்போது|அடுத்த|පැමිණෙන්නේ|කීයටද|ඊළඟ)/.test(lower)) return 'arrival';
  if (/(from|to|travel|go|bus|route|find|பேருந்து|බස්)/.test(lower)) return 'journey_search';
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
  const unsupportedLocation = findUnsupportedLocationMention(trimmed);
  if (unsupportedLocation) {
    const supportedList = BUS_STOPS.map((s) => s.name).join(', ');
    return {
      text: `"${unsupportedLocation}" is not supported by the current demonstration network. Supported stops are: ${supportedList}.`,
      intent: 'unsupported_location',
      mode: 'rule-based',
      actionRoute: null,
    };
  }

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

  if (intent === 'journey_guardian') {
    const guardianRoute =
      effectiveFrom && effectiveTo && effectiveFrom !== effectiveTo
        ? `/journey-guardian?from=${encodeURIComponent(
            effectiveFrom
          )}&to=${encodeURIComponent(effectiveTo)}`
        : '/journey-guardian';

    return {
      text: 'You can configure your arrival deadline, walking duration, travel budget, and Student Travel Mode in GoBus Journey Guardian for live leave-home countdowns and automatic alternative replanning.',
      intent,
      mode: 'rule-based',
      actionRoute: guardianRoute,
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
    const lang = detectQueryLanguage(trimmed);
    const arrivalTime = formatTimeClock(earliest.adjustedArrivalMs);
    if (lang === 'ta') {
      return {
        text: `${fromName} → ${toName} அடுத்த பேருந்து: ${earliest.name} (${earliest.registrationNumber}), வருகை நேரம் ${arrivalTime} (சுமார் ${earliest.remainingWaitMinutes} நிமிடங்களில்).`,
        intent,
        mode: 'rule-based',
        language: 'ta',
        actionRoute,
      };
    }
    if (lang === 'si') {
      return {
        text: `${fromName} → ${toName} ඊළඟ බස් රථය: ${earliest.name} (${earliest.registrationNumber}), පැමිණෙන වේලාව ${arrivalTime} (මිනිත්තු ${earliest.remainingWaitMinutes} කින්).`,
        intent,
        mode: 'rule-based',
        language: 'si',
        actionRoute,
      };
    }
    return {
      text: `The next bus from ${fromName} to ${toName} is ${earliest.name} (${earliest.registrationNumber}), estimated to arrive at ${arrivalTime} (in ${earliest.remainingWaitMinutes} min).`,
      intent,
      mode: 'rule-based',
      language: 'en',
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

