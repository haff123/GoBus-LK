import { createInitialBuses } from '../data/busData';
import { isValidBusRecord } from '../utils/validators';

export const STORAGE_KEY = 'gobus-lk-buses-v2';

export function loadBusesFromStorage(storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0 && parsed.every(isValidBusRecord)) {
        return { ok: true, buses: parsed, warning: '' };
      }
      const fallback = createInitialBuses();
      const saveRes = saveBusesToStorage(fallback, storage);
      return {
        ok: saveRes.ok,
        buses: fallback,
        warning: saveRes.ok
          ? 'Stored bus data was invalid and has been restored to demonstration defaults.'
          : saveRes.warning,
      };
    }
  } catch {
    const fallback = createInitialBuses();
    const saveRes = saveBusesToStorage(fallback, storage);
    return {
      ok: false,
      buses: fallback,
      warning: saveRes.ok
        ? 'Stored bus data was corrupted and has been reset to demonstration defaults.'
        : 'Browser storage is unavailable. Changes will remain in memory for this session only.',
    };
  }

  const initial = createInitialBuses();
  const saveRes = saveBusesToStorage(initial, storage);
  return {
    ok: saveRes.ok,
    buses: initial,
    warning: saveRes.warning,
  };
}

export function saveBusesToStorage(buses, storage = globalThis.localStorage) {
  try {
    if (!storage) {
      return {
        ok: false,
        warning: 'Browser storage is unavailable. Changes may not survive a refresh.',
      };
    }
    storage.setItem(STORAGE_KEY, JSON.stringify(buses));
    return { ok: true, warning: '' };
  } catch {
    return {
      ok: false,
      warning:
        'Unable to save changes to browser storage (quota or privacy restriction). Changes may not survive a refresh.',
    };
  }
}

export function subscribeToStorageUpdates(onExternalBuses) {
  if (typeof window === 'undefined') return () => {};

  const handleStorage = (event) => {
    if (event.key !== STORAGE_KEY || !event.newValue) return;
    try {
      const parsed = JSON.parse(event.newValue);
      if (Array.isArray(parsed) && parsed.length > 0 && parsed.every(isValidBusRecord)) {
        onExternalBuses(parsed);
      }
    } catch {
      // Ignore malformed external storage payloads
    }
  };

  window.addEventListener('storage', handleStorage);
  return () => window.removeEventListener('storage', handleStorage);
}

export const localTransitAdapter = {
  loadBuses: loadBusesFromStorage,
  saveBuses: saveBusesToStorage,
  getBusById: (buses, busId) =>
    Array.isArray(buses) ? buses.find((b) => b.id === busId) || null : null,
  subscribe: subscribeToStorageUpdates,
};

