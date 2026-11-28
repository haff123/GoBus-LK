import { SAMPLE_BUSES } from '../data/busData';

const KEYS = {
  BUSES: 'gobus_lk_buses_v1',
  LAST_SEARCH: 'gobus_lk_last_search_v1',
  RECENT_SEARCHES: 'gobus_lk_recent_searches_v1',
  SAVED_BUSES: 'gobus_lk_saved_buses_v1',
};

function safeParse(raw, fallback) {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function loadBuses() {
  const stored = safeParse(localStorage.getItem(KEYS.BUSES), null);
  if (Array.isArray(stored) && stored.length > 0) {
    return stored;
  }
  localStorage.setItem(KEYS.BUSES, JSON.stringify(SAMPLE_BUSES));
  return SAMPLE_BUSES;
}

export function loadLastSearch() {
  return safeParse(localStorage.getItem(KEYS.LAST_SEARCH), {
    from: 'Oluvil',
    to: 'Batticaloa',
  });
}

export function saveLastSearch(from, to) {
  localStorage.setItem(KEYS.LAST_SEARCH, JSON.stringify({ from, to }));
}

export function loadRecentSearches() {
  return safeParse(localStorage.getItem(KEYS.RECENT_SEARCHES), []);
}

export function addRecentSearch(from, to) {
  if (!from || !to || from === to) return loadRecentSearches();
  const current = loadRecentSearches().filter(
    (item) => !(item.from === from && item.to === to)
  );
  const updated = [{ from, to, timestamp: Date.now() }, ...current].slice(0, 4);
  localStorage.setItem(KEYS.RECENT_SEARCHES, JSON.stringify(updated));
  return updated;
}

export function loadSavedBusIds() {
  return safeParse(localStorage.getItem(KEYS.SAVED_BUSES), []);
}

export function toggleSavedBusId(busId) {
  const current = loadSavedBusIds();
  const exists = current.includes(busId);
  const updated = exists ? current.filter((id) => id !== busId) : [...current, busId];
  localStorage.setItem(KEYS.SAVED_BUSES, JSON.stringify(updated));
  return updated;
}

