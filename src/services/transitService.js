import { BUS_STOPS, createInitialBuses } from '../data/busData';
import { findMatchingBuses } from '../utils/transitEngine';

/**
 * Transit service layer.
 * Separates data access and calculations from UI components.
 */
export function getAvailableLocations() {
  return BUS_STOPS;
}

export function getSampleBuses(baseTimeMs = Date.now()) {
  return createInitialBuses(baseTimeMs);
}

export function searchSampleBuses(fromStopId, toStopId, nowMs = Date.now()) {
  return findMatchingBuses(createInitialBuses(nowMs), fromStopId, toStopId, nowMs);
}
