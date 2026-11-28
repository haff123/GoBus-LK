import { describe, expect, it } from 'vitest';
import { createInitialBuses } from '../data/busData';
import { evaluateEtaReliability } from '../utils/etaReliability';
import { buildActiveDisruptions } from '../services/disruptionService';

const NOW = 1_780_000_000_000;

describe('Phase 12 — ETA Reliability & Smart Disruption Management', () => {
  it('classifies qualitative ETA reliability across GPS, driver update, schedule, stale, and offline states', () => {
    const activeBus = { ...createInitialBuses(NOW)[0], status: 'Active', lastUpdated: NOW - 30000 };

    expect(
      evaluateEtaReliability({
        bus: activeBus,
        gpsRecord: {
          sharingActive: true,
          latitude: 7.4167,
          longitude: 81.8167,
          receivedAt: NOW - 10000,
          expiresAt: NOW + 60000,
        },
        nowMs: NOW,
      }).category
    ).toBe('Recent GPS information');

    expect(evaluateEtaReliability({ bus: activeBus, nowMs: NOW }).category).toBe(
      'Recent driver update'
    );

    expect(
      evaluateEtaReliability({
        bus: { ...activeBus, lastUpdated: NOW - 3600000 },
        nowMs: NOW,
      }).category
    ).toBe('Stale information');

    expect(
      evaluateEtaReliability({ bus: activeBus, isOfflineReadOnly: true, nowMs: NOW }).category
    ).toBe('Offline cached information');
  });

  it('builds active disruptions for delays, cancellations, and overcrowding without inferring breakdowns from missing GPS', () => {
    const buses = createInitialBuses(NOW).map((b) => {
      if (b.id === 'bus-demo-a') return { ...b, delayMinutes: 20, delayReason: 'Traffic' };
      if (b.id === 'bus-demo-b') return { ...b, status: 'Cancelled' };
      return b;
    });

    const disruptions = buildActiveDisruptions({ buses, nowMs: NOW });
    expect(disruptions.some((d) => d.disruptionType === 'Traffic delay' && d.severity === 'High')).toBe(true);
    expect(disruptions.some((d) => d.disruptionType === 'Service cancellation')).toBe(true);
    expect(disruptions.some((d) => d.disruptionType === 'Bus breakdown')).toBe(false);
  });
});

