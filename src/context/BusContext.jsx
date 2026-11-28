import { useCallback, useEffect, useRef, useState } from 'react';
import { BUS_STOPS, ROUTES, createInitialBuses } from '../data/busData';
import { BusContext } from './busContextValue';
import { createTransitRepository } from '../services/transitRepository';
import {
  STORAGE_KEY,
  localTransitAdapter,
} from '../services/localTransitRepository';
import {
  loadCloudOfflineCache,
  loadCloudSnapshot,
  saveCloudOfflineCache,
  subscribeToCloudTrips,
  updateCloudTrip,
} from '../services/supabaseTransitRepository';
import {
  getSupabaseClient,
  getSupabaseConfig,
  getTransitMode,
} from '../lib/supabase';
import { validateBusUpdate } from '../utils/validators';

export { STORAGE_KEY };

const localRepository = createTransitRepository(localTransitAdapter);

function getMaxUpdatedAt(list) {
  if (!Array.isArray(list) || list.length === 0) return 0;
  return list.reduce(
    (max, item) =>
      Number.isFinite(item?.lastUpdated) && item.lastUpdated > max
        ? item.lastUpdated
        : max,
    0
  );
}

export function BusProvider({ children }) {
  const mode = getTransitMode();
  const isCloudMode = mode === 'cloud';
  const { isConfigured } = getSupabaseConfig();
  const supabase = isCloudMode && isConfigured ? getSupabaseClient() : null;

  const [initialLocal] = useState(() =>
    isCloudMode ? { buses: [], warning: '' } : localRepository.loadBuses()
  );

  const [buses, setBuses] = useState(() => initialLocal.buses);
  const [storageWarning, setStorageWarning] = useState(
    () => initialLocal.warning || ''
  );
  const [lastSyncedAt, setLastSyncedAt] = useState(() => Date.now());
  const [connectionStatus, setConnectionStatus] = useState(() => {
    if (!isCloudMode) return 'Local Demo Mode';
    if (!isConfigured) return 'Cloud Configuration Missing';
    return 'Connecting to Cloud';
  });
  const [cloudError, setCloudError] = useState('');

  const busesRef = useRef(buses);
  const busMetaMapRef = useRef({});

  useEffect(() => {
    busesRef.current = buses;
  }, [buses]);

  const applyCloudSnapshot = useCallback(
    (snap) => {
      if (!snap.ok) {
        const cached = loadCloudOfflineCache();
        if (cached) {
          busesRef.current = cached.buses;
          setBuses(cached.buses);
          setLastSyncedAt(cached.cachedAt || Date.now());
          setConnectionStatus('Offline Cached Data');
          setCloudError(snap.error);
        } else {
          setConnectionStatus('Cloud Connection Error');
          setCloudError(snap.error);
        }
        return () => {};
      }

      busMetaMapRef.current = snap.busMetaMap;
      busesRef.current = snap.buses;
      setBuses(snap.buses);
      setLastSyncedAt(Date.now());

      return subscribeToCloudTrips(supabase, {
        busMetaMap: snap.busMetaMap,
        onTripChange: (event) => {
          setBuses((prev) => {
            let next;
            if (event.type === 'DELETE') {
              next = prev.filter((b) => b.id !== event.id);
            } else {
              const incoming = event.bus;
              const existing = prev.find((b) => b.id === incoming.id);
              if (existing && (incoming.revision || 0) < (existing.revision || 0)) {
                return prev;
              }
              next = existing
                ? prev.map((b) => (b.id === incoming.id ? incoming : b))
                : [...prev, incoming];
            }
            busesRef.current = next;
            saveCloudOfflineCache(next);
            return next;
          });
          setLastSyncedAt(Date.now());
        },
        onStatusChange: (rtStatus) => {
          if (rtStatus === 'SUBSCRIBED') {
            setConnectionStatus('Cloud Connected');
            setCloudError('');
          } else if (rtStatus === 'CHANNEL_ERROR' || rtStatus === 'TIMED_OUT') {
            setConnectionStatus('Reconnecting');
          } else if (rtStatus === 'CLOSED') {
            setConnectionStatus((prev) =>
              prev === 'Offline Cached Data' ? prev : 'Reconnecting'
            );
          }
        },
      });
    },
    [supabase]
  );

  // Initialize Local cross-tab sync OR Cloud snapshot + Realtime subscription
  useEffect(() => {
    if (!isCloudMode) {
      return localRepository.subscribe((incomingBuses) => {
        const currentMax = getMaxUpdatedAt(busesRef.current);
        const incomingMax = getMaxUpdatedAt(incomingBuses);
        if (incomingMax < currentMax) return;
        setBuses(incomingBuses);
        setLastSyncedAt(Date.now());
      });
    }

    if (!supabase) return undefined;

    let active = true;
    let cleanup = () => {};

    loadCloudSnapshot(supabase).then((snap) => {
      if (!active) return;
      cleanup = applyCloudSnapshot(snap);
    });

    return () => {
      active = false;
      cleanup?.();
    };
  }, [isCloudMode, supabase, applyCloudSnapshot]);

  const updateBus = useCallback(
    async (busId, patch) => {
      const existing = localRepository.getBusById(busesRef.current, busId);
      const check = validateBusUpdate(existing, patch);
      if (!check.ok) {
        return { ok: false, error: check.error };
      }

      if (isCloudMode) {
        if (!supabase || connectionStatus === 'Offline Cached Data' || connectionStatus === 'Cloud Connection Error') {
          return {
            ok: false,
            error: 'Cloud connection is unavailable. Updates are disabled while offline.',
          };
        }

        const res = await updateCloudTrip(supabase, {
          tripId: busId,
          expectedRevision: existing.revision || 1,
          patch,
          busMetaMap: busMetaMapRef.current,
        });

        if (!res.ok) {
          if (res.conflict) {
            const snap = await loadCloudSnapshot(supabase);
            if (snap.ok) {
              busesRef.current = snap.buses;
              setBuses(snap.buses);
              setLastSyncedAt(Date.now());
            }
          }
          return { ok: false, conflict: res.conflict, error: res.error };
        }

        if (res.bus) {
          setBuses((prev) => {
            const next = prev.map((b) => (b.id === busId ? res.bus : b));
            busesRef.current = next;
            saveCloudOfflineCache(next);
            return next;
          });
          setLastSyncedAt(Date.now());
        }

        return { ok: true, storageOk: true, storageWarning: '' };
      }

      // Local Mode update
      const now = Date.now();
      const nextBuses = busesRef.current.map((bus) => {
        if (bus.id !== busId) return bus;
        const nextDelay =
          patch.delayMinutes !== undefined
            ? Math.round(Number(patch.delayMinutes))
            : bus.delayMinutes;
        return {
          ...bus,
          ...patch,
          delayMinutes: nextDelay,
          lastUpdated: now,
        };
      });

      busesRef.current = nextBuses;
      setBuses(nextBuses);
      setLastSyncedAt(now);

      const saveRes = localRepository.saveBuses(nextBuses);
      setStorageWarning(saveRes.warning || '');

      return {
        ok: true,
        storageOk: saveRes.ok,
        storageWarning: saveRes.warning || '',
      };
    },
    [isCloudMode, supabase, connectionStatus]
  );

  const updateBusStatus = useCallback(
    (busId, status) => updateBus(busId, { status }),
    [updateBus]
  );

  const updateBusDelay = useCallback(
    (busId, delayMinutes, delayReason = '') => {
      const num = Number(delayMinutes);
      const clamped = Number.isFinite(num) ? Math.round(num) : delayMinutes;
      return updateBus(busId, {
        delayMinutes: clamped,
        delayReason: clamped > 0 ? delayReason : '',
      });
    },
    [updateBus]
  );

  const updateCurrentStop = useCallback(
    (busId, stopIndex) => updateBus(busId, { currentStopIndex: stopIndex }),
    [updateBus]
  );

  const updateCrowdLevel = useCallback(
    (busId, crowdLevel) => updateBus(busId, { crowdLevel }),
    [updateBus]
  );

  const startJourney = useCallback(
    (busId) => updateBus(busId, { status: 'Active' }),
    [updateBus]
  );

  const endJourney = useCallback(
    (busId) => updateBus(busId, { status: 'Completed' }),
    [updateBus]
  );

  const cancelJourney = useCallback(
    (busId) => updateBus(busId, { status: 'Cancelled' }),
    [updateBus]
  );

  const resetDemoData = useCallback(() => {
    if (isCloudMode) {
      return busesRef.current;
    }
    const now = Date.now();
    const fresh = createInitialBuses(now);
    busesRef.current = fresh;
    setBuses(fresh);
    setLastSyncedAt(now);

    const saveRes = localRepository.saveBuses(fresh);
    setStorageWarning(saveRes.warning || '');
    return fresh;
  }, [isCloudMode]);

  const isOfflineReadOnly =
    isCloudMode &&
    (connectionStatus === 'Offline Cached Data' ||
      connectionStatus === 'Cloud Connection Error' ||
      connectionStatus === 'Cloud Configuration Missing');

  const retryCloudSync = useCallback(async () => {
    if (!supabase) return () => {};
    setConnectionStatus('Connecting to Cloud');
    setCloudError('');
    const snap = await loadCloudSnapshot(supabase);
    return applyCloudSnapshot(snap);
  }, [supabase, applyCloudSnapshot]);

  const value = {
    demoMode: true,
    isCloudMode,
    connectionStatus,
    cloudError,
    isOfflineReadOnly,
    retryCloudSync,
    stops: BUS_STOPS,
    routes: ROUTES,
    buses,
    lastSyncedAt,
    storageWarning,
    updateBus,
    updateBusStatus,
    updateBusDelay,
    updateCurrentStop,
    updateCrowdLevel,
    startJourney,
    endJourney,
    cancelJourney,
    resetDemoData,
  };

  return <BusContext.Provider value={value}>{children}</BusContext.Provider>;
}
