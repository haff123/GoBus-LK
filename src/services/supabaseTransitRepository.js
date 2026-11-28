import { isValidBusRecord } from '../utils/validators';

export const CLOUD_CACHE_KEY = 'gobus-lk-cloud-cache-v1';

/**
 * Maps a PostgreSQL bus_trips row + buses metadata into the camelCase
 * application model consumed by transitEngine.js.
 */
export function mapDbTripToBus(row, busMetaMap = {}) {
  if (!row || typeof row !== 'object') return null;

  const meta = busMetaMap[row.bus_id] || row.buses || {};
  const scheduledStartTime = Date.parse(row.scheduled_start_at);
  const lastUpdated = Date.parse(row.updated_at);
  const locationUpdatedAt = row.location_updated_at
    ? Date.parse(row.location_updated_at)
    : null;

  const mapped = {
    id: row.id,
    busId: row.bus_id,
    registrationNumber: meta.registration_number || row.registration_number || 'N/A',
    name: meta.name || row.name || row.bus_id,
    type: meta.bus_type || row.bus_type || 'Local',
    routeId: row.route_id,
    currentStopIndex: Number(row.current_stop_index ?? 0),
    scheduledStartTime,
    stopOffsets: Array.isArray(row.stop_offsets) ? row.stop_offsets.map(Number) : [],
    fareMultiplier: Number(row.fare_multiplier ?? 1),
    delayMinutes: Number(row.delay_minutes ?? 0),
    delayReason: row.delay_reason || '',
    crowdLevel: row.crowd_level || 'Low',
    status: row.status || 'Scheduled',
    bookingEnabled: Boolean(row.booking_enabled),
    seatLayoutId: row.seat_layout_id || null,
    seatCapacity: Number(meta.seat_capacity ?? row.seat_capacity ?? 32),
    isOperatorApproved: Boolean(row.is_operator_approved),
    bookingCutoffMinutes: Number(row.booking_cutoff_minutes ?? 5),
    bookingOpensAt: row.booking_opens_at ? Date.parse(row.booking_opens_at) : null,
    bookingClosesAt: row.booking_closes_at ? Date.parse(row.booking_closes_at) : null,
    operatorName: meta.operator_name || row.operator_name || 'GoBus Demo Partner (Fictional)',
    amenities: Array.isArray(meta.amenities)
      ? meta.amenities
      : Array.isArray(row.amenities)
        ? row.amenities
        : [],
    imageUrl: meta.image_url || row.image_url || null,
    paymentMethod: row.payment_method || 'Pay on Boarding',
    cancellationPolicy:
      row.cancellation_policy || 'Free cancellation before scheduled departure.',
    lastUpdated: Number.isFinite(lastUpdated) ? lastUpdated : Date.now(),
    revision: Number(row.revision ?? 1),
    isDemo: Boolean(row.is_demo),
    latitude: row.latitude ?? null,
    longitude: row.longitude ?? null,
    accuracyMeters: row.accuracy_meters ?? null,
    locationUpdatedAt: Number.isFinite(locationUpdatedAt) ? locationUpdatedAt : null,
    locationSource: row.location_source ?? null,
  };

  return isValidBusRecord(mapped) ? mapped : null;
}

export function saveCloudOfflineCache(buses, storage = globalThis.localStorage) {
  try {
    if (!storage || !Array.isArray(buses)) return false;
    storage.setItem(
      CLOUD_CACHE_KEY,
      JSON.stringify({
        version: 1,
        source: 'supabase-cloud-cache',
        cachedAt: Date.now(),
        buses,
      })
    );
    return true;
  } catch {
    return false;
  }
}

export function loadCloudOfflineCache(storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem(CLOUD_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      parsed.version === 1 &&
      Array.isArray(parsed.buses) &&
      parsed.buses.length > 0 &&
      parsed.buses.every(isValidBusRecord)
    ) {
      return {
        buses: parsed.buses,
        cachedAt: Number.isFinite(parsed.cachedAt) ? parsed.cachedAt : null,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export async function loadCloudSnapshot(supabase) {
  if (!supabase) {
    return { ok: false, error: 'Supabase client is not configured.', buses: [], busMetaMap: {} };
  }

  try {
    const [busesRes, tripsRes] = await Promise.all([
      supabase.from('buses').select('*'),
      supabase.from('bus_trips').select('*').order('id', { ascending: true }),
    ]);

    if (busesRes.error) {
      return { ok: false, error: busesRes.error.message, buses: [], busMetaMap: {} };
    }
    if (tripsRes.error) {
      return { ok: false, error: tripsRes.error.message, buses: [], busMetaMap: {} };
    }

    const busMetaMap = Object.fromEntries(
      (busesRes.data || []).map((b) => [b.id, b])
    );

    const mapped = (tripsRes.data || [])
      .map((row) => mapDbTripToBus(row, busMetaMap))
      .filter(Boolean);

    saveCloudOfflineCache(mapped);

    return { ok: true, buses: mapped, busMetaMap, error: '' };
  } catch {
    return {
      ok: false,
      error: 'Unable to connect to cloud transportation database.',
      buses: [],
      busMetaMap: {},
    };
  }
}

export async function updateCloudTrip(
  supabase,
  { tripId, expectedRevision, patch, busMetaMap = {} }
) {
  if (!supabase) {
    return { ok: false, error: 'Supabase client is not available.' };
  }

  try {
    const { data, error } = await supabase.rpc('update_driver_bus_trip', {
      p_trip_id: tripId,
      p_expected_revision: expectedRevision,
      p_status: patch.status ?? null,
      p_current_stop_index: patch.currentStopIndex ?? null,
      p_delay_minutes: patch.delayMinutes ?? null,
      p_delay_reason: patch.delayReason ?? null,
      p_crowd_level: patch.crowdLevel ?? null,
    });

    if (error) {
      const msg = error.message || 'Database rejected the trip update.';
      const isConflict = msg.includes('REVISION_CONFLICT');
      return {
        ok: false,
        conflict: isConflict,
        error: isConflict
          ? 'Another update occurred on this bus. Reloaded latest trip state.'
          : msg,
      };
    }

    const updated = mapDbTripToBus(data, busMetaMap);
    return { ok: true, bus: updated, error: '' };
  } catch {
    return {
      ok: false,
      error: 'Network error while saving update to cloud database.',
    };
  }
}

export function subscribeToCloudTrips(
  supabase,
  { busMetaMap = {}, onTripChange, onStatusChange }
) {
  if (!supabase) return () => {};

  const channel = supabase
    .channel(`gobus-bus-trips-${Date.now()}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'bus_trips' },
      (payload) => {
        if (payload.eventType === 'DELETE') {
          if (payload.old?.id) {
            onTripChange?.({ type: 'DELETE', id: payload.old.id });
          }
          return;
        }
        const mapped = mapDbTripToBus(payload.new, busMetaMap);
        if (mapped) {
          onTripChange?.({ type: payload.eventType, bus: mapped });
        }
      }
    )
    .subscribe((status) => {
      onStatusChange?.(status);
    });

  return () => {
    supabase.removeChannel(channel);
  };
}

