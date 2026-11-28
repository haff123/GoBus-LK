import { useCallback, useEffect, useState } from 'react';
import { BUS_STOPS, ROUTES, createInitialBuses } from '../data/busData';
import { BusContext } from './busContextValue';

export const STORAGE_KEY = 'gobus-lk-buses-v1';

const VALID_STATUSES = ['Scheduled', 'Active', 'Completed', 'Cancelled'];
const VALID_CROWD_LEVELS = ['Low', 'Medium', 'Full'];

function isValidBusRecord(bus) {
  return (
    bus &&
    typeof bus.id === 'string' &&
    typeof bus.routeId === 'string' &&
    typeof bus.scheduledStartTime === 'number' &&
    Array.isArray(bus.stopOffsets) &&
    VALID_STATUSES.includes(bus.status) &&
    VALID_CROWD_LEVELS.includes(bus.crowdLevel)
  );
}

function loadInitialBusesFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0 && parsed.every(isValidBusRecord)) {
        return parsed;
      }
    }
  } catch {
    // Fall back to fresh sample data if LocalStorage is corrupted or unavailable
  }

  const initial = createInitialBuses();
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
  } catch {
    // Ignore storage quota errors
  }
  return initial;
}

export function BusProvider({ children }) {
  const [buses, setBuses] = useState(() => loadInitialBusesFromStorage());
  const [lastSyncedAt, setLastSyncedAt] = useState(() => Date.now());

  const persistBuses = useCallback((updater) => {
    setBuses((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage write errors
      }
      setLastSyncedAt(Date.now());
      return next;
    });
  }, []);

  // Synchronize updates across tabs of the same browser & origin
  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key !== STORAGE_KEY || !event.newValue) return;
      try {
        const parsed = JSON.parse(event.newValue);
        if (Array.isArray(parsed) && parsed.length > 0 && parsed.every(isValidBusRecord)) {
          setBuses(parsed);
          setLastSyncedAt(Date.now());
        }
      } catch {
        // Ignore malformed external storage payloads
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const updateBus = useCallback(
    (busId, patch) => {
      const now = Date.now();
      persistBuses((prev) =>
        prev.map((bus) =>
          bus.id === busId ? { ...bus, ...patch, lastUpdated: now } : bus
        )
      );
    },
    [persistBuses]
  );

  const updateBusStatus = useCallback(
    (busId, status) => {
      if (!VALID_STATUSES.includes(status)) return;
      updateBus(busId, { status });
    },
    [updateBus]
  );

  const updateBusDelay = useCallback(
    (busId, delayMinutes, delayReason = '') => {
      const clamped = Math.max(0, Math.min(180, Math.round(Number(delayMinutes) || 0)));
      updateBus(busId, {
        delayMinutes: clamped,
        delayReason: clamped > 0 ? delayReason : '',
      });
    },
    [updateBus]
  );

  const updateCurrentStop = useCallback(
    (busId, stopIndex) => {
      const idx = Math.max(0, Math.round(Number(stopIndex) || 0));
      updateBus(busId, { currentStopIndex: idx });
    },
    [updateBus]
  );

  const updateCrowdLevel = useCallback(
    (busId, crowdLevel) => {
      if (!VALID_CROWD_LEVELS.includes(crowdLevel)) return;
      updateBus(busId, { crowdLevel });
    },
    [updateBus]
  );

  const startJourney = useCallback(
    (busId) => {
      updateBus(busId, { status: 'Active' });
    },
    [updateBus]
  );

  const endJourney = useCallback(
    (busId) => {
      updateBus(busId, { status: 'Completed' });
    },
    [updateBus]
  );

  const cancelJourney = useCallback(
    (busId) => {
      updateBus(busId, { status: 'Cancelled' });
    },
    [updateBus]
  );

  const resetDemoData = useCallback(() => {
    const fresh = createInitialBuses(Date.now());
    persistBuses(fresh);
    return fresh;
  }, [persistBuses]);

  const value = {
    demoMode: true,
    stops: BUS_STOPS,
    routes: ROUTES,
    buses,
    lastSyncedAt,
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

