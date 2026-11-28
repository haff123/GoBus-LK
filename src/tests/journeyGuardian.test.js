import { describe, expect, it } from 'vitest';
import { createInitialBuses } from '../data/busData';
import {
  evaluateDeadlineStatus,
  evaluateDepartureStatus,
  evaluateJourneyGuardian,
  parseColomboDeadlineMs,
} from '../utils/journeyGuardian';
import {
  loadGuardianPreferences,
  sanitizeGuardianPreferences,
} from '../services/journeyGuardianStorage';

// 07:20 AM Sri Lanka Time (+05:30)
const REF_0720_MS = Date.parse('2026-11-28T07:20:00+05:30');
const DEADLINE_0800_MS = Date.parse('2026-11-28T08:00:00+05:30');
const MIN = 60 * 1000;

describe('GoBus Journey Guardian — Phase 07 Unit & Scenario Tests', () => {
  it('executes the exact 07:20 AM -> 08:00 AM Kalmunai-Oluvil demonstration and 20-min delay replanning', () => {
    const buses = createInitialBuses(REF_0720_MS);

    const initial = evaluateJourneyGuardian({
      buses,
      fromStopId: 'kalmunai',
      toStopId: 'oluvil',
      nowMs: REF_0720_MS,
      walkToStopMinutes: 3,
      walkFromDestMinutes: 0,
      safetyBufferMinutes: 2,
      arriveBeforeEnabled: true,
      deadlineMs: DEADLINE_0800_MS,
      budgetEnabled: true,
      maxBudgetLKR: 100,
      preference: 'fastest',
      monitoredBusId: 'bus-demo-a',
      isMonitoring: true,
    });

    expect(initial.recommendedJourney.id).toBe('bus-demo-a');
    expect(initial.recommendedJourney.estimatedBoardingMs).toBe(REF_0720_MS + 5 * MIN); // 07:25 AM
    expect(initial.recommendedJourney.estimatedFinalArrivalMs).toBe(REF_0720_MS + 30 * MIN); // 07:50 AM
    expect(initial.recommendedJourney.recommendedDepartureMs).toBe(REF_0720_MS); // 07:20 AM
    expect(initial.recommendedJourney.estimatedFareLKR).toBe(80);
    expect(initial.recommendedJourney.deadlineMarginMinutes).toBe(10);
    expect(initial.eligibleJourneys.map((j) => j.id)).toContain('bus-demo-b');

    // Driver reports 20-minute delay on Express Bus A (counted once)
    const delayedBuses = buses.map((b) =>
      b.id === 'bus-demo-a' ? { ...b, delayMinutes: 20 } : b
    );

    const afterDelay = evaluateJourneyGuardian({
      buses: delayedBuses,
      fromStopId: 'kalmunai',
      toStopId: 'oluvil',
      nowMs: REF_0720_MS,
      walkToStopMinutes: 3,
      walkFromDestMinutes: 0,
      safetyBufferMinutes: 2,
      arriveBeforeEnabled: true,
      deadlineMs: DEADLINE_0800_MS,
      budgetEnabled: true,
      maxBudgetLKR: 100,
      preference: 'fastest',
      monitoredBusId: 'bus-demo-a',
      isMonitoring: true,
    });

    expect(afterDelay.disruptionDetected).toBe(true);
    expect(afterDelay.guardianStatus).toBe('Alternative Available');
    expect(afterDelay.recommendedJourney.id).toBe('bus-demo-b');
    expect(afterDelay.betterAlternative.id).toBe('bus-demo-b');
    expect(afterDelay.betterAlternative.recommendedDepartureMs).toBe(REF_0720_MS + 10 * MIN); // 07:30 AM
    expect(afterDelay.betterAlternative.estimatedFinalArrivalMs).toBe(REF_0720_MS + 35 * MIN); // 07:55 AM
    expect(afterDelay.betterAlternative.deadlineMarginMinutes).toBe(5);
    expect(afterDelay.fareSavingsVsMonitored).toBe(20);
    expect(afterDelay.arrivalImprovementVsMonitored).toBe(15);
  });

  it('classifies Smart Leave Now statuses: Leave Later, Leave Now, Boarding Risk, Bus Unreachable', () => {
    const boarding = REF_0720_MS + 15 * MIN;
    expect(
      evaluateDepartureStatus({
        estimatedBoardingMs: boarding,
        walkToStopMinutes: 8,
        safetyBufferMinutes: 2,
        nowMs: REF_0720_MS,
      }).departureStatus
    ).toBe('Leave Later');

    expect(
      evaluateDepartureStatus({
        estimatedBoardingMs: REF_0720_MS + 7 * MIN,
        walkToStopMinutes: 3,
        safetyBufferMinutes: 2,
        nowMs: REF_0720_MS,
      }).departureStatus
    ).toBe('Leave Now');

    expect(
      evaluateDepartureStatus({
        estimatedBoardingMs: REF_0720_MS + 4 * MIN,
        walkToStopMinutes: 3,
        safetyBufferMinutes: 2,
        nowMs: REF_0720_MS,
      }).departureStatus
    ).toBe('Boarding Risk');

    expect(
      evaluateDepartureStatus({
        estimatedBoardingMs: REF_0720_MS + 2 * MIN,
        walkToStopMinutes: 5,
        safetyBufferMinutes: 2,
        nowMs: REF_0720_MS,
      }).departureStatus
    ).toBe('Bus Unreachable');
  });

  it('evaluates arrival deadlines, tight 5-min margin, destination walk, and midnight crossing', () => {
    const late = evaluateDeadlineStatus({
      estimatedFinalArrivalMs: DEADLINE_0800_MS + 10 * MIN,
      deadlineMs: DEADLINE_0800_MS,
    });
    expect(late.deadlineStatus).toBe('Expected late arrival');

    const tight = evaluateDeadlineStatus({
      estimatedFinalArrivalMs: DEADLINE_0800_MS - 3 * MIN,
      deadlineMs: DEADLINE_0800_MS,
    });
    expect(tight.deadlineStatus).toBe('Tight arrival margin');

    const within = evaluateDeadlineStatus({
      estimatedFinalArrivalMs: DEADLINE_0800_MS - 10 * MIN,
      deadlineMs: DEADLINE_0800_MS,
    });
    expect(within.deadlineStatus).toBe('Within deadline');

    const none = evaluateDeadlineStatus({
      estimatedFinalArrivalMs: DEADLINE_0800_MS,
      deadlineMs: null,
    });
    expect(none.deadlineStatus).toBe('Deadline not specified');

    // Midnight crossing: 23:50 today vs 00:30 next day
    const lateNight = parseColomboDeadlineMs('2026-11-28', '23:50');
    const afterMidnight = parseColomboDeadlineMs('2026-11-29', '00:30');
    expect(afterMidnight).toBeGreaterThan(lateNight);
  });

  it('enforces budget constraints including explicit zero budget and destination walk', () => {
    const buses = createInitialBuses(REF_0720_MS);

    // Rs. 70 budget excludes Express Bus A (Rs. 80) and picks Local Bus B (Rs. 60)
    const budget70 = evaluateJourneyGuardian({
      buses,
      fromStopId: 'kalmunai',
      toStopId: 'oluvil',
      nowMs: REF_0720_MS,
      budgetEnabled: true,
      maxBudgetLKR: 70,
    });
    expect(budget70.recommendedJourney.id).toBe('bus-demo-b');
    expect(budget70.recommendedJourney.budgetRemainingLKR).toBe(10);

    // Explicit Rs. 0 budget excludes all paid buses
    const budget0 = evaluateJourneyGuardian({
      buses,
      fromStopId: 'kalmunai',
      toStopId: 'oluvil',
      nowMs: REF_0720_MS,
      budgetEnabled: true,
      maxBudgetLKR: 0,
    });
    expect(budget0.recommendedJourney).toBeNull();
    expect(budget0.eligibleJourneys).toEqual([]);

    // Destination walking adds to final arrival timestamp
    const withWalk = evaluateJourneyGuardian({
      buses,
      fromStopId: 'kalmunai',
      toStopId: 'oluvil',
      nowMs: REF_0720_MS,
      walkFromDestMinutes: 10,
    });
    expect(withWalk.recommendedJourney.estimatedFinalArrivalMs).toBe(
      REF_0720_MS + 40 * MIN
    );
  });

  it('supports Student Travel Mode early-arrival margin and optimization preferences', () => {
    const buses = createInitialBuses(REF_0720_MS);
    const lectureStartMs = Date.parse('2026-11-28T08:05:00+05:30');

    // 08:05 - 10 min margin = 07:55 deadline -> both Bus A (07:50) and Bus B (07:55) qualify
    const studentRes = evaluateJourneyGuardian({
      buses,
      fromStopId: 'kalmunai',
      toStopId: 'oluvil',
      nowMs: REF_0720_MS,
      studentMode: true,
      activityStartMs: lectureStartMs,
      earlyArrivalMarginMinutes: 10,
      preference: 'cheapest',
    });
    expect(studentRes.effectiveDeadlineMs).toBe(Date.parse('2026-11-28T07:55:00+05:30'));
    expect(studentRes.recommendedJourney.id).toBe('bus-demo-b');

    const leastCrowded = evaluateJourneyGuardian({
      buses,
      fromStopId: 'kalmunai',
      toStopId: 'oluvil',
      nowMs: REF_0720_MS,
      preference: 'least-crowded',
    });
    expect(leastCrowded.recommendedJourney.id).toBe('bus-demo-a');
  });

  it('excludes cancelled/completed/unreachable buses, handles Full buses, invalid timestamps, and past deadlines', () => {
    const buses = createInitialBuses(REF_0720_MS).map((b) => {
      if (b.id === 'bus-demo-a') return { ...b, status: 'Cancelled' };
      if (b.id === 'bus-demo-b') return { ...b, crowdLevel: 'Full' };
      return b;
    });

    const res = evaluateJourneyGuardian({
      buses,
      fromStopId: 'kalmunai',
      toStopId: 'oluvil',
      nowMs: REF_0720_MS,
      arriveBeforeEnabled: true,
      deadlineMs: REF_0720_MS - 10 * MIN, // past deadline
    });
    expect(res.deadlineInPast).toBe(true);
    expect(res.recommendedJourney).toBeNull();

    // Invalid date/time strings return null
    expect(parseColomboDeadlineMs('invalid', '08:00')).toBeNull();

    // Full bus capacity warning when only Full bus is eligible
    const fullOnly = evaluateJourneyGuardian({
      buses: [buses.find((b) => b.id === 'bus-demo-b')],
      fromStopId: 'kalmunai',
      toStopId: 'oluvil',
      nowMs: REF_0720_MS,
    });
    expect(fullOnly.capacityWarning).toBe(true);
    expect(fullOnly.recommendedJourney.id).toBe('bus-demo-b');
  });

  it('sanitizes invalid saved Journey Guardian preferences safely', () => {
    const badStorage = {
      getItem: () => '{bad-json',
    };
    const loaded = loadGuardianPreferences(badStorage, REF_0720_MS);
    expect(loaded.ok).toBe(false);
    expect(loaded.preferences.fromStopId).toBe('kalmunai');

    const sanitized = sanitizeGuardianPreferences(
      {
        fromStopId: 'unknown-stop',
        toStopId: 'kalmunai',
        walkToStopMinutes: 999,
        safetyBufferMinutes: -5,
        maxBudgetLKR: -100,
      },
      REF_0720_MS
    );
    expect(sanitized.fromStopId).toBe('kalmunai');
    expect(sanitized.toStopId).toBe('oluvil');
    expect(sanitized.walkToStopMinutes).toBe(120);
    expect(sanitized.safetyBufferMinutes).toBe(2);
    expect(sanitized.maxBudgetLKR).toBe(100);
  });
});
