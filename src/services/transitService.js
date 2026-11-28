import { LOCATIONS, SAMPLE_BUSES, findMatchingBuses } from '../data/busData';

/**
 * Transit service layer (Phase 01 Foundation).
 * Separates data access and calculations from UI components.
 */
export function getAvailableLocations() {
  return LOCATIONS;
}

export function getSampleBuses() {
  return SAMPLE_BUSES;
}

export function searchSampleBuses(from, to) {
  return findMatchingBuses(SAMPLE_BUSES, from, to);
}

