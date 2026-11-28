// Prototype data freshness evaluation heuristics (not measured ETA accuracy).

export const DEFAULT_FRESHNESS_THRESHOLDS = {
  recentMaxAgeMs: 10 * 60 * 1000, // 10 minutes
  staleMaxAgeMs: 60 * 60 * 1000,  // 60 minutes
};

export function evaluateBusFreshness(
  bus,
  nowMs = Date.now(),
  thresholds = DEFAULT_FRESHNESS_THRESHOLDS
) {
  if (!bus || typeof bus !== 'object') {
    return {
      sourceType: 'Unknown',
      lastUpdated: null,
      ageMs: null,
      status: 'Unknown',
      explanation: 'Bus record is missing or invalid.',
    };
  }

  const updatedAt = Number.isFinite(bus.locationUpdatedAt)
    ? bus.locationUpdatedAt
    : Number.isFinite(bus.lastUpdated)
    ? bus.lastUpdated
    : null;

  const sourceType = bus.locationSource
    ? bus.locationSource
    : bus.status === 'Active'
    ? 'Driver-reported stop (Demo)'
    : 'Scheduled demo timetable';

  if (updatedAt === null || !Number.isFinite(nowMs)) {
    return {
      sourceType,
      lastUpdated: null,
      ageMs: null,
      status: 'Unknown',
      explanation: 'Last update timestamp is unavailable.',
    };
  }

  const ageMs = Math.max(0, nowMs - updatedAt);

  if (bus.status === 'Scheduled' && (bus.delayMinutes || 0) === 0 && ageMs > thresholds.recentMaxAgeMs) {
    return {
      sourceType,
      lastUpdated: updatedAt,
      ageMs,
      status: 'Schedule only',
      explanation: 'Based on scheduled demonstration timetable without recent driver updates.',
    };
  }

  if (ageMs <= thresholds.recentMaxAgeMs) {
    return {
      sourceType,
      lastUpdated: updatedAt,
      ageMs,
      status: 'Recent update',
      explanation: 'Recently updated in the local demonstration state.',
    };
  }

  return {
    sourceType,
    lastUpdated: updatedAt,
    ageMs,
    status: 'Stale update',
    explanation: 'Last status update is older than the recent freshness window.',
  };
}

