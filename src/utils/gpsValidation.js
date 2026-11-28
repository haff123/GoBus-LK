// Prototype GPS validation, throttling heuristics, and Haversine displacement.

export const GPS_THROTTLE_DEFAULTS = {
  minIntervalMs: 5000,
  minMoveMeters: 10,
  stationaryRefreshMs: 25000,
  maxReadingAgeMs: 30000,
  maxFutureSkewMs: 10000,
};

export function isValidCoordinates(lat, lng) {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

export function isValidAccuracy(accuracyMeters) {
  return Number.isFinite(accuracyMeters) && accuracyMeters > 0;
}

export function mpsToKmh(speedMps) {
  if (speedMps === null || speedMps === undefined || !Number.isFinite(speedMps) || speedMps < 0) {
    return null;
  }
  return Math.round(speedMps * 3.6 * 10) / 10;
}

export function haversineMeters(lat1, lng1, lat2, lng2) {
  if (!isValidCoordinates(lat1, lng1) || !isValidCoordinates(lat2, lng2)) {
    return 0;
  }
  const R = 6371000;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function validateGpsReading(reading, nowMs = Date.now()) {
  if (!reading || typeof reading !== 'object') {
    return { ok: false, error: 'Missing GPS reading.' };
  }

  const { latitude, longitude, accuracyMeters, speedMps, headingDegrees, capturedAt } = reading;

  if (!isValidCoordinates(latitude, longitude)) {
    return { ok: false, error: 'Invalid latitude or longitude.' };
  }

  if (!isValidAccuracy(accuracyMeters)) {
    return { ok: false, error: 'Invalid GPS accuracy value.' };
  }

  if (speedMps !== null && speedMps !== undefined && (!Number.isFinite(speedMps) || speedMps < 0)) {
    return { ok: false, error: 'Invalid GPS speed value.' };
  }

  if (
    headingDegrees !== null &&
    headingDegrees !== undefined &&
    (!Number.isFinite(headingDegrees) || headingDegrees < 0 || headingDegrees > 360)
  ) {
    return { ok: false, error: 'Invalid GPS heading value.' };
  }

  if (!Number.isFinite(capturedAt)) {
    return { ok: false, error: 'Invalid GPS capture timestamp.' };
  }

  if (nowMs - capturedAt > GPS_THROTTLE_DEFAULTS.maxReadingAgeMs) {
    return { ok: false, error: 'GPS reading is too old to publish.' };
  }

  if (capturedAt - nowMs > GPS_THROTTLE_DEFAULTS.maxFutureSkewMs) {
    return { ok: false, error: 'GPS reading timestamp is in the future.' };
  }

  return { ok: true };
}

export function shouldUploadGpsReading({
  lastUploaded,
  candidate,
  nowMs = Date.now(),
  config = GPS_THROTTLE_DEFAULTS,
}) {
  const valid = validateGpsReading(candidate, nowMs);
  if (!valid.ok) return { shouldUpload: false, reason: valid.error };

  if (!lastUploaded) {
    return { shouldUpload: true, reason: 'Initial reading' };
  }

  if (candidate.capturedAt <= lastUploaded.capturedAt) {
    return { shouldUpload: false, reason: 'Duplicate or out-of-order reading' };
  }

  const elapsedSinceUpload = nowMs - lastUploaded.uploadedAt;
  if (elapsedSinceUpload < config.minIntervalMs) {
    return { shouldUpload: false, reason: 'Throttled (minimum interval)' };
  }

  const movedMeters = haversineMeters(
    lastUploaded.latitude,
    lastUploaded.longitude,
    candidate.latitude,
    candidate.longitude
  );

  if (movedMeters >= config.minMoveMeters) {
    return { shouldUpload: true, reason: 'Significant movement' };
  }

  if (elapsedSinceUpload >= config.stationaryRefreshMs) {
    return { shouldUpload: true, reason: 'Stationary lease refresh' };
  }

  return { shouldUpload: false, reason: 'Below movement threshold' };
}

