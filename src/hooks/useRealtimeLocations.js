import { useCallback, useEffect, useState } from 'react';
import { getSupabaseClient } from '../lib/supabase';
import { useBus } from './useBus';
import {
  loadPublicLocations,
  subscribeToPublicLocations,
} from '../services/gpsRepository';

/**
 * Shared passenger-side hook for public Realtime GPS locations.
 * Keeps frequent GPS updates separate from BusContext operational state
 * and never persists exact GPS coordinates to LocalStorage.
 */
export function useRealtimeLocations() {
  const { isCloudMode, isOfflineReadOnly } = useBus();
  const [locationsByTripId, setLocationsByTripId] = useState({});
  const [locationSyncStatus, setLocationSyncStatus] = useState('idle');

  const applyIncomingLocation = useCallback((incoming) => {
    if (!incoming?.tripId) return;
    setLocationsByTripId((prev) => {
      const existing = prev[incoming.tripId];
      if (existing && (incoming.revision || 0) < (existing.revision || 0)) {
        return prev;
      }
      if (!incoming.sharingActive) {
        return {
          ...prev,
          [incoming.tripId]: {
            ...incoming,
            latitude: null,
            longitude: null,
            sharingActive: false,
          },
        };
      }
      return {
        ...prev,
        [incoming.tripId]: incoming,
      };
    });
  }, []);

  useEffect(() => {
    if (!isCloudMode || isOfflineReadOnly) {
      return undefined;
    }

    const supabase = getSupabaseClient();
    if (!supabase) return undefined;

    let active = true;
    let unsubscribe = () => {};

    loadPublicLocations(supabase).then((res) => {
      if (!active) return;
      if (res.ok) {
        setLocationsByTripId(res.locations);
      }
      unsubscribe = subscribeToPublicLocations(supabase, {
        onLocationChange: (loc) => {
          if (active) applyIncomingLocation(loc);
        },
        onStatusChange: (status) => {
          if (active) setLocationSyncStatus(status);
        },
      });
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [isCloudMode, isOfflineReadOnly, applyIncomingLocation]);

  return {
    locationsByTripId: isCloudMode && !isOfflineReadOnly ? locationsByTripId : {},
    locationSyncStatus,
  };
}

