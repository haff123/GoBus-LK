import { useCallback, useEffect, useState } from 'react';
import { getSupabaseClient } from '../lib/supabase';
import { useBus } from './useBus';
import {
  getLocalSeatAvailability,
  loadCloudSeatAvailability,
} from '../services/bookingService';
import {
  createSeatsForLayout,
  getSeatCountFromLayout,
} from '../utils/bookingValidation';

export function useSeatAvailability(
  tripId,
  layoutId = 'layout-32-standard',
  seatCapacity = getSeatCountFromLayout(layoutId, 32)
) {
  const { isCloudMode, isOfflineReadOnly } = useBus();
  const [seats, setSeats] = useState(() =>
    isCloudMode
      ? createSeatsForLayout(layoutId, seatCapacity)
      : getLocalSeatAvailability(tripId, globalThis.localStorage, layoutId, seatCapacity)
  );
  const [loading, setLoading] = useState(Boolean(isCloudMode));
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    if (!tripId) return;
    if (!isCloudMode) {
      setSeats(
        getLocalSeatAvailability(tripId, globalThis.localStorage, layoutId, seatCapacity)
      );
      setLoading(false);
      return;
    }
    if (isOfflineReadOnly) {
      setLoading(false);
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase) {
      setLoading(false);
      return;
    }

    const res = await loadCloudSeatAvailability(supabase, tripId);
    if (res.ok && res.seats.length > 0) {
      const base = createSeatsForLayout(layoutId, seatCapacity);
      const byId = Object.fromEntries(res.seats.map((s) => [s.id, s]));
      setSeats(
        base.map((b) => (byId[b.id] ? { ...b, ...byId[b.id] } : b))
      );
      setError('');
    } else if (!res.ok) {
      setError(res.error);
    }
    setLoading(false);
  }, [tripId, isCloudMode, isOfflineReadOnly, layoutId, seatCapacity]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) refresh();
    });
    return () => {
      active = false;
    };
  }, [refresh]);

  useEffect(() => {
    if (!isCloudMode || isOfflineReadOnly || !tripId) return undefined;
    const supabase = getSupabaseClient();
    if (!supabase) return undefined;

    const channel = supabase
      .channel(`gobus-seats-${tripId}-${Date.now()}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'seat_availability_public',
          filter: `trip_id=eq.${tripId}`,
        },
        (payload) => {
          const row = payload.new;
          if (!row?.seat_id) return;
          setSeats((prev) =>
            prev.map((s) =>
              s.id === row.seat_id
                ? {
                    ...s,
                    occupiedSegments: row.occupied_segments || [],
                    isReservable: row.is_reservable,
                    revision: row.revision,
                  }
                : s
            )
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isCloudMode, isOfflineReadOnly, tripId]);

  return { seats, loading, error, refresh };
}
