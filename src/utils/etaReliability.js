import { evaluateBusFreshness } from './dataFreshness';
import { classifyLocationFreshness } from './locationFreshness';

/**
 * Evaluates qualitative ETA reliability (never fabricated percentages).
 */
export function evaluateEtaReliability({
  bus,
  gpsRecord = null,
  isOfflineReadOnly = false,
  nowMs = Date.now(),
}) {
  if (!bus) {
    return {
      category: 'Information unavailable',
      tone: 'neutral',
      description: 'No bus record available.',
    };
  }

  if (isOfflineReadOnly) {
    return {
      category: 'Offline cached information',
      tone: 'warning',
      description: 'Showing cached snapshot while cloud connectivity is unavailable.',
    };
  }

  const gpsFreshness = classifyLocationFreshness(gpsRecord, nowMs);
  if (gpsRecord?.sharingActive && gpsFreshness.isLive) {
    return {
      category: 'Recent GPS information',
      tone: 'success',
      description: `Driver smartphone GPS updated ${gpsFreshness.ageSeconds}s ago (schedule-based ETA).`,
    };
  }

  const opFreshness = evaluateBusFreshness(bus, nowMs);
  if (opFreshness.status === 'Recent update' && bus.status === 'Active') {
    return {
      category: 'Recent driver update',
      tone: 'success',
      description: 'Based on recent driver-reported stop and status updates.',
    };
  }

  if (opFreshness.status === 'Stale update') {
    return {
      category: 'Stale information',
      tone: 'warning',
      description: 'Last operational update is older than the recent freshness window.',
    };
  }

  return {
    category: 'Schedule-based estimate',
    tone: 'neutral',
    description: 'Estimated from demonstration timetable and reported delays.',
  };
}

