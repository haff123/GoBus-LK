// Prototype GPS accuracy & location freshness heuristics (not statistically validated).
import { isValidAccuracy, isValidCoordinates } from './gpsValidation';

export const GPS_ACCURACY_THRESHOLDS = {
  goodMaxMeters: 30,
  moderateMaxMeters: 100,
  maxUsableMeters: 500,
};

export const GPS_FRESHNESS_THRESHOLDS = {
  freshMaxAgeMs: 30 * 1000,
  agingMaxAgeMs: 60 * 1000,
};

export function classifyGpsAccuracy(
  accuracyMeters,
  thresholds = GPS_ACCURACY_THRESHOLDS
) {
  if (!isValidAccuracy(accuracyMeters)) {
    return { category: 'Unknown', label: 'Unknown accuracy', isUsable: false };
  }
  if (accuracyMeters <= thresholds.goodMaxMeters) {
    return { category: 'Good', label: `Good (${Math.round(accuracyMeters)}m)`, isUsable: true };
  }
  if (accuracyMeters <= thresholds.moderateMaxMeters) {
    return {
      category: 'Moderate',
      label: `Moderate (${Math.round(accuracyMeters)}m)`,
      isUsable: true,
    };
  }
  return {
    category: 'Poor',
    label: `Poor (${Math.round(accuracyMeters)}m)`,
    isUsable: accuracyMeters <= thresholds.maxUsableMeters,
  };
}

export function classifyLocationFreshness(
  gpsRecord,
  nowMs = Date.now(),
  thresholds = GPS_FRESHNESS_THRESHOLDS
) {
  if (!gpsRecord || !gpsRecord.sharingActive) {
    return { status: 'Unavailable', ageSeconds: null, isLive: false };
  }

  if (!isValidCoordinates(gpsRecord.latitude, gpsRecord.longitude)) {
    return { status: 'Unavailable', ageSeconds: null, isLive: false };
  }

  if (Number.isFinite(gpsRecord.expiresAt) && gpsRecord.expiresAt <= nowMs) {
    return { status: 'Expired', ageSeconds: null, isLive: false };
  }

  const refTime = Number.isFinite(gpsRecord.receivedAt)
    ? gpsRecord.receivedAt
    : gpsRecord.capturedAt;

  if (!Number.isFinite(refTime) || !Number.isFinite(nowMs)) {
    return { status: 'Unavailable', ageSeconds: null, isLive: false };
  }

  const ageMs = Math.max(0, nowMs - refTime);
  const ageSeconds = Math.round(ageMs / 1000);

  if (ageMs <= thresholds.freshMaxAgeMs) {
    return { status: 'Fresh', ageSeconds, isLive: true };
  }
  if (ageMs <= thresholds.agingMaxAgeMs) {
    return { status: 'Aging', ageSeconds, isLive: true };
  }
  return { status: 'Stale', ageSeconds, isLive: false };
}

/**
 * Resolves the authoritative display location for a bus:
 * 1. Fresh/valid shared Browser GPS
 * 2. Driver-reported current stop (Active trip)
 * 3. Approximate scheduled/simulated stop
 * 4. Unavailable
 */
export function resolveBusLocation(bus, gpsRecord, stopCoords, nowMs = Date.now()) {
  const freshness = classifyLocationFreshness(gpsRecord, nowMs);
  const accuracy = classifyGpsAccuracy(gpsRecord?.accuracyMeters);

  if (
    gpsRecord &&
    gpsRecord.sharingActive &&
    freshness.isLive &&
    accuracy.isUsable &&
    isValidCoordinates(gpsRecord.latitude, gpsRecord.longitude)
  ) {
    return {
      source: 'browser_geolocation',
      sourceLabel: 'Browser GPS',
      latitude: gpsRecord.latitude,
      longitude: gpsRecord.longitude,
      accuracyMeters: gpsRecord.accuracyMeters,
      accuracyCategory: accuracy.category,
      speedMps: gpsRecord.speedMps ?? null,
      freshness,
      isGpsActive: true,
    };
  }

  if (stopCoords && isValidCoordinates(stopCoords.lat, stopCoords.lng)) {
    const isActiveStop = bus?.status === 'Active';
    return {
      source: isActiveStop ? 'driver_stop' : 'simulated_schedule',
      sourceLabel: isActiveStop ? 'Driver-Reported Stop' : 'Simulated Schedule',
      latitude: stopCoords.lat,
      longitude: stopCoords.lng,
      accuracyMeters: null,
      accuracyCategory: 'N/A',
      speedMps: null,
      freshness,
      isGpsActive: false,
    };
  }

  return {
    source: 'unavailable',
    sourceLabel: 'Location Unavailable',
    latitude: null,
    longitude: null,
    accuracyMeters: null,
    accuracyCategory: 'N/A',
    speedMps: null,
    freshness,
    isGpsActive: false,
  };
}

