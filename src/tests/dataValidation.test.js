import { describe, expect, it } from 'vitest';
import {
  BUS_STOPS,
  ROUTES,
  ROUTE_MAP,
  STOP_MAP,
  createInitialBuses,
} from '../data/busData';

const VALID_CROWD = ['Low', 'Medium', 'Full'];
const VALID_STATUS = ['Scheduled', 'Active', 'Completed', 'Cancelled'];

describe('Transportation Dataset Integrity (Task 12.15)', () => {
  it('has unique stop IDs with valid approximate coordinates', () => {
    const ids = BUS_STOPS.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const stop of BUS_STOPS) {
      expect(stop.coordinates).toBeTruthy();
      expect(Number.isFinite(stop.coordinates.lat)).toBe(true);
      expect(Number.isFinite(stop.coordinates.lng)).toBe(true);
      expect(stop.isApproximate).toBe(true);
    }
  });

  it('has unique route IDs with matching segment durations and fares', () => {
    const ids = ROUTES.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);

    for (const route of ROUTES) {
      expect(route.stopIds.length).toBeGreaterThanOrEqual(2);
      for (const stopId of route.stopIds) {
        expect(STOP_MAP[stopId]).toBeDefined();
      }
      expect(route.segmentDurations.length).toBe(route.stopIds.length - 1);
      expect(route.segmentFares.length).toBe(route.stopIds.length - 1);
      expect(route.segmentDurations.every((d) => typeof d === 'number' && d >= 0)).toBe(true);
      expect(route.segmentFares.every((f) => typeof f === 'number' && f >= 0)).toBe(true);
    }
  });

  it('generates valid, unique bus trips on reset', () => {
    const fixedNow = 1_780_000_000_000;
    const buses = createInitialBuses(fixedNow);
    const ids = buses.map((b) => b.id);
    expect(new Set(ids).size).toBe(ids.length);

    for (const bus of buses) {
      const route = ROUTE_MAP[bus.routeId];
      expect(route).toBeDefined();
      expect(bus.currentStopIndex).toBeGreaterThanOrEqual(0);
      expect(bus.currentStopIndex).toBeLessThan(route.stopIds.length);
      expect(Number.isFinite(bus.scheduledStartTime)).toBe(true);
      expect(bus.delayMinutes).toBeGreaterThanOrEqual(0);
      expect(VALID_CROWD).toContain(bus.crowdLevel);
      expect(VALID_STATUS).toContain(bus.status);
    }
  });
});

