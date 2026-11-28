import { isValidCoordinates } from '../utils/gpsValidation';

export function mapDbLocationToApp(row) {
  if (!row || typeof row !== 'object' || typeof row.trip_id !== 'string') {
    return null;
  }

  const lat = row.latitude !== null && row.latitude !== undefined ? Number(row.latitude) : null;
  const lng = row.longitude !== null && row.longitude !== undefined ? Number(row.longitude) : null;
  const hasCoords = isValidCoordinates(lat, lng);

  const capturedAt = row.captured_at ? Date.parse(row.captured_at) : null;
  const receivedAt = row.received_at ? Date.parse(row.received_at) : null;
  const expiresAt = row.expires_at ? Date.parse(row.expires_at) : null;

  return {
    tripId: row.trip_id,
    latitude: hasCoords ? lat : null,
    longitude: hasCoords ? lng : null,
    accuracyMeters:
      row.accuracy_meters !== null && row.accuracy_meters !== undefined
        ? Number(row.accuracy_meters)
        : null,
    speedMps:
      row.speed_mps !== null && row.speed_mps !== undefined
        ? Number(row.speed_mps)
        : null,
    headingDegrees:
      row.heading_degrees !== null && row.heading_degrees !== undefined
        ? Number(row.heading_degrees)
        : null,
    capturedAt: Number.isFinite(capturedAt) ? capturedAt : null,
    receivedAt: Number.isFinite(receivedAt) ? receivedAt : null,
    sharingActive: Boolean(row.sharing_active) && hasCoords,
    expiresAt: Number.isFinite(expiresAt) ? expiresAt : null,
    locationSource: row.location_source || 'none',
    revision: Number(row.revision ?? 1),
  };
}

export async function startSharingSession(supabase, tripId) {
  if (!supabase) return { ok: false, error: 'Supabase client is unavailable.' };
  try {
    const { data, error } = await supabase.rpc('start_trip_location_sharing', {
      p_trip_id: tripId,
    });
    if (error) return { ok: false, error: error.message || 'Unable to start GPS session.' };
    const row = Array.isArray(data) ? data[0] : data;
    if (!row?.session_id) {
      return { ok: false, error: 'Invalid sharing session response.' };
    }
    return {
      ok: true,
      sessionId: row.session_id,
      expiresAt: row.expires_at ? Date.parse(row.expires_at) : null,
    };
  } catch {
    return { ok: false, error: 'Network error while starting GPS sharing session.' };
  }
}

export async function publishLocation(supabase, { tripId, sessionId, reading }) {
  if (!supabase) return { ok: false, error: 'Supabase client is unavailable.' };
  try {
    const { data, error } = await supabase.rpc('publish_trip_location', {
      p_trip_id: tripId,
      p_session_id: sessionId,
      p_latitude: reading.latitude,
      p_longitude: reading.longitude,
      p_accuracy_meters: reading.accuracyMeters,
      p_speed_mps: reading.speedMps ?? null,
      p_heading_degrees: reading.headingDegrees ?? null,
      p_captured_at: new Date(reading.capturedAt).toISOString(),
    });

    if (error) {
      const msg = error.message || 'Location upload rejected.';
      return {
        ok: false,
        expired: msg.includes('GPS_SESSION_EXPIRED'),
        rateLimited: msg.includes('RATE_LIMIT'),
        error: msg,
      };
    }

    return { ok: true, location: mapDbLocationToApp(data), error: '' };
  } catch {
    return { ok: false, networkError: true, error: 'Network error uploading GPS location.' };
  }
}

export async function stopSharingSession(supabase, { tripId, sessionId }) {
  if (!supabase) return { ok: false, error: 'Supabase client is unavailable.' };
  try {
    const { data, error } = await supabase.rpc('stop_trip_location_sharing', {
      p_trip_id: tripId,
      p_session_id: sessionId ?? null,
    });
    if (error) return { ok: false, error: error.message || 'Unable to stop GPS session.' };
    return { ok: true, location: mapDbLocationToApp(data), error: '' };
  } catch {
    return { ok: false, error: 'Network error stopping GPS sharing.' };
  }
}

export async function loadPublicLocations(supabase) {
  if (!supabase) return { ok: false, locations: {}, error: 'Supabase unavailable.' };
  try {
    const { data, error } = await supabase.from('bus_locations').select('*');
    if (error) return { ok: false, locations: {}, error: error.message };

    const map = {};
    for (const row of data || []) {
      const mapped = mapDbLocationToApp(row);
      if (mapped) map[mapped.tripId] = mapped;
    }
    return { ok: true, locations: map, error: '' };
  } catch {
    return { ok: false, locations: {}, error: 'Unable to load vehicle locations.' };
  }
}

export function subscribeToPublicLocations(
  supabase,
  { onLocationChange, onStatusChange }
) {
  if (!supabase) return () => {};

  const channel = supabase
    .channel(`gobus-bus-locations-${Date.now()}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'bus_locations' },
      (payload) => {
        if (payload.eventType === 'DELETE' && payload.old?.trip_id) {
          onLocationChange?.({
            tripId: payload.old.trip_id,
            sharingActive: false,
            latitude: null,
            longitude: null,
            revision: Number.MAX_SAFE_INTEGER,
          });
          return;
        }
        const mapped = mapDbLocationToApp(payload.new);
        if (mapped) onLocationChange?.(mapped);
      }
    )
    .subscribe((status) => {
      onStatusChange?.(status);
    });

  return () => {
    supabase.removeChannel(channel);
  };
}

