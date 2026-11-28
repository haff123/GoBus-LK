export const DEFAULT_GEOLOCATION_OPTIONS = {
  enableHighAccuracy: true,
  maximumAge: 0,
  timeout: 15000,
};

export function isGeolocationSupported(nav = globalThis.navigator) {
  return Boolean(nav && nav.geolocation && typeof nav.geolocation.watchPosition === 'function');
}

export function isSecureGeolocationContext(win = globalThis.window) {
  if (!win) return false;
  if (typeof win.isSecureContext === 'boolean') return win.isSecureContext;
  const host = win.location?.hostname;
  return host === 'localhost' || host === '127.0.0.1';
}

export function normalizeGeolocationPosition(position) {
  if (!position || !position.coords) return null;
  const { latitude, longitude, accuracy, speed, heading } = position.coords;

  return {
    latitude,
    longitude,
    accuracyMeters: accuracy,
    speedMps: typeof speed === 'number' && Number.isFinite(speed) && speed >= 0 ? speed : null,
    headingDegrees:
      typeof heading === 'number' && Number.isFinite(heading) && heading >= 0 && heading <= 360
        ? heading
        : null,
    capturedAt: Number.isFinite(position.timestamp) ? position.timestamp : Date.now(),
  };
}

export function mapGeolocationError(err) {
  if (!err) {
    return { code: 'UNKNOWN', message: 'Unexpected location service error.' };
  }
  switch (err.code) {
    case 1:
      return {
        code: 'PERMISSION_DENIED',
        message:
          'Location permission was denied. Enable location access in your browser or continue using manual stop updates.',
      };
    case 2:
      return {
        code: 'POSITION_UNAVAILABLE',
        message:
          'Device location is currently unavailable. Ensure GPS/location services are turned on.',
      };
    case 3:
      return {
        code: 'TIMEOUT',
        message: 'Location request timed out. Waiting for a clearer GPS signal.',
      };
    default:
      return {
        code: 'UNKNOWN',
        message: err.message || 'Unable to read device location.',
      };
  }
}

export function startGeolocationWatch(
  onReading,
  onError,
  options = DEFAULT_GEOLOCATION_OPTIONS,
  nav = globalThis.navigator
) {
  if (!isGeolocationSupported(nav)) {
    return { ok: false, watchId: null, error: 'Browser geolocation is not supported.' };
  }

  const watchId = nav.geolocation.watchPosition(
    (pos) => {
      const normalized = normalizeGeolocationPosition(pos);
      if (normalized) onReading?.(normalized);
    },
    (err) => {
      onError?.(mapGeolocationError(err));
    },
    options
  );

  return { ok: true, watchId, error: '' };
}

export function stopGeolocationWatch(watchId, nav = globalThis.navigator) {
  if (watchId !== null && watchId !== undefined && nav?.geolocation?.clearWatch) {
    nav.geolocation.clearWatch(watchId);
  }
}

