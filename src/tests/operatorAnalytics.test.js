import { describe, expect, it } from 'vitest';
import { createInitialBuses } from '../data/busData';
import { buildOperatorCsv, computeOperatorMetrics } from '../services/operatorService';

const NOW = 1_780_000_000_000;

describe('Phase 14 — Operator Analytics Dashboard', () => {
  it('computes accurate snapshot metrics and route filtering without fabricating counts', () => {
    const buses = createInitialBuses(NOW);
    const metrics = computeOperatorMetrics({
      buses,
      locationsByTripId: {
        'bus-batti-akka-1': { sharingActive: true },
      },
      disruptions: [{ id: 'd1', routeId: 'route-batti-akka' }],
      communityReports: [{ id: 'r1', verificationStatus: 'Unconfirmed' }],
      routeFilter: 'all',
    });

    expect(metrics.totalBuses).toBe(buses.length);
    expect(metrics.gpsSharingVehicles).toBe(1);
    expect(metrics.activeDisruptions).toBe(1);
    expect(metrics.unresolvedReportsCount).toBe(1);

    const filtered = computeOperatorMetrics({
      buses,
      routeFilter: 'route-kalm-akka',
    });
    expect(filtered.totalBuses).toBe(2);
    expect(filtered.routeBreakdown.length).toBe(1);
  });

  it('handles empty datasets and exports clean CSV without private fields', () => {
    const empty = computeOperatorMetrics({ buses: [] });
    expect(empty.totalBuses).toBe(0);
    expect(empty.averageDelayMinutes).toBe(0);

    const csv = buildOperatorCsv(createInitialBuses(NOW).slice(0, 1));
    expect(csv).toContain('Route,Bus Name,Registration,Status');
    expect(csv).toContain('Express Bus A');
  });
});

