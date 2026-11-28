import { describe, expect, it } from 'vitest';
import { createInitialBuses } from '../data/busData';
import { planMultiBusJourneys } from '../utils/transferPlanner';

const FIXED_NOW = 1_780_000_000_000;
const MIN = 60 * 1000;

describe('Phase 10 — Multi-Bus Transfer Planner', () => {
  it('finds a valid 1-transfer journey Sammanthurai -> Kalmunai -> Oluvil', () => {
    const buses = createInitialBuses(FIXED_NOW);
    const plan = planMultiBusJourneys({
      buses,
      fromStopId: 'sammanthurai',
      toStopId: 'oluvil',
      nowMs: FIXED_NOW,
      maxTransfers: 1,
      minTransferBufferMinutes: 5,
    });

    expect(plan.directJourneys).toEqual([]);
    expect(plan.transferJourneys.length).toBeGreaterThan(0);

    const viaKalmunai = plan.transferJourneys.find(
      (j) => j.transferStopId === 'kalmunai' && j.legs[1].id === 'bus-batti-akka-1'
    );
    expect(viaKalmunai).toBeDefined();
    expect(viaKalmunai.transfers).toBe(1);
    expect(viaKalmunai.legs[0].id).toBe('bus-samm-kalm-1');
    expect(viaKalmunai.transferWaitMinutes).toBeGreaterThanOrEqual(5);
    expect(viaKalmunai.totalFareLKR).toBe(
      viaKalmunai.firstBusFareLKR + viaKalmunai.connectingBusFareLKR
    );
  });

  it('detects missed connections when leg 1 is delayed and selects the next connecting bus', () => {
    // Delay bus-samm-kalm-1 by 20 min so it arrives at Kalmunai at +50m, missing bus-batti-akka-1 (+48m)
    const delayed = createInitialBuses(FIXED_NOW).map((b) =>
      b.id === 'bus-samm-kalm-1' ? { ...b, delayMinutes: 20 } : b
    );

    const plan = planMultiBusJourneys({
      buses: delayed,
      fromStopId: 'sammanthurai',
      toStopId: 'oluvil',
      nowMs: FIXED_NOW,
      maxTransfers: 1,
      minTransferBufferMinutes: 5,
    });

    expect(plan.missedConnections.length).toBeGreaterThan(0);
    expect(
      plan.missedConnections.some(
        (m) =>
          m.firstBusName === 'Valley Local 214' &&
          m.secondBusName === 'Eastern Express 98'
      )
    ).toBe(true);
    // Switches to bus-batti-akka-2 (arrives Kalmunai at +67m)
    expect(plan.transferJourneys.some((j) => j.legs[1].id === 'bus-batti-akka-2')).toBe(true);
  });

  it('enforces budget, deadline, and boarded-leg preservation constraints', () => {
    const buses = createInitialBuses(FIXED_NOW);
    const tightBudget = planMultiBusJourneys({
      buses,
      fromStopId: 'sammanthurai',
      toStopId: 'oluvil',
      nowMs: FIXED_NOW,
      maxBudgetLKR: 50,
    });
    expect(tightBudget.allJourneys).toEqual([]);

    const boarded = planMultiBusJourneys({
      buses,
      fromStopId: 'sammanthurai',
      toStopId: 'oluvil',
      nowMs: FIXED_NOW,
      boardedLeg: {
        busId: 'bus-samm-kalm-1',
        busName: 'Valley Local 214',
        fromStopId: 'sammanthurai',
        fromStopName: 'Sammanthurai',
        toStopId: 'kalmunai',
        toStopName: 'Kalmunai',
        arrivalMs: FIXED_NOW + 30 * MIN,
        fareLKR: 75,
        crowdRank: 2,
      },
    });
    expect(boarded.transferJourneys.length).toBeGreaterThan(0);
    expect(boarded.transferJourneys[0].legs[0].isBoarded).toBe(true);
  });
});
