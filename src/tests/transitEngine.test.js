import { describe, expect, it } from 'vitest';
import { createInitialBuses } from '../data/busData';
import { analyzeJourneys, findMatchingBuses } from '../utils/transitEngine';

const FIXED_NOW = 1_780_000_000_000;
const MIN = 60 * 1000;

describe('GoBus LK ETA & Smart Recommendation Engine', () => {
  it('matches direct routes in the correct direction and intermediate stops', () => {
    const buses = createInitialBuses(FIXED_NOW);
    const matches = findMatchingBuses(buses, 'kalmunai', 'oluvil', FIXED_NOW);
    expect(matches.length).toBeGreaterThanOrEqual(2);
    expect(matches.every((b) => b.fromIndex < b.toIndex)).toBe(true);
  });

  it('excludes reverse-direction buses', () => {
    const buses = createInitialBuses(FIXED_NOW);
    const matches = findMatchingBuses(buses, 'kalmunai', 'sammanthurai', FIXED_NOW);
    expect(matches.some((b) => b.routeId === 'route-samm-kalm')).toBe(false);
    expect(matches.some((b) => b.routeId === 'route-kalm-samm')).toBe(true);
  });

  it('excludes completed and cancelled journeys', () => {
    const buses = createInitialBuses(FIXED_NOW).map((b) => {
      if (b.id === 'bus-demo-a') return { ...b, status: 'Completed' };
      if (b.id === 'bus-demo-b') return { ...b, status: 'Cancelled' };
      return b;
    });
    const matches = findMatchingBuses(buses, 'kalmunai', 'oluvil', FIXED_NOW);
    expect(matches.some((b) => b.id === 'bus-demo-a')).toBe(false);
    expect(matches.some((b) => b.id === 'bus-demo-b')).toBe(false);
  });

  it('excludes active buses that have already passed the boarding stop', () => {
    const buses = createInitialBuses(FIXED_NOW).map((b) =>
      b.id === 'bus-demo-a'
        ? { ...b, status: 'Active', currentStopIndex: 2 } // Passed Kalmunai (0)
        : b
    );
    const matches = findMatchingBuses(buses, 'kalmunai', 'oluvil', FIXED_NOW);
    expect(matches.some((b) => b.id === 'bus-demo-a')).toBe(false);
  });

  it('excludes expired boarding times unless bus is at the boarding stop', () => {
    const buses = [
      {
        id: 'expired-bus',
        registrationNumber: 'EP-0001',
        name: 'Expired Bus',
        type: 'Local',
        routeId: 'route-kalm-akka',
        currentStopIndex: 0,
        scheduledStartTime: FIXED_NOW - 10 * MIN,
        stopOffsets: [0, 5, 10, 15, 20, 27, 35],
        fareMultiplier: 1,
        delayMinutes: 0,
        crowdLevel: 'Low',
        status: 'Scheduled',
      },
      {
        id: 'boarding-now-bus',
        registrationNumber: 'EP-0002',
        name: 'Boarding Now Bus',
        type: 'Local',
        routeId: 'route-kalm-akka',
        currentStopIndex: 0,
        scheduledStartTime: FIXED_NOW - 2 * MIN,
        stopOffsets: [0, 5, 10, 15, 20, 27, 35],
        fareMultiplier: 1,
        delayMinutes: 0,
        crowdLevel: 'Low',
        status: 'Active',
      },
    ];
    const matches = findMatchingBuses(buses, 'kalmunai', 'oluvil', FIXED_NOW);
    expect(matches.map((b) => b.id)).toEqual(['boarding-now-bus']);
    expect(matches[0].remainingWaitMinutes).toBe(0);
  });

  it('executes the Kalmunai -> Oluvil demo scenario and switches recommendation after 20-min delay', () => {
    const buses = createInitialBuses(FIXED_NOW);
    const initialMatches = findMatchingBuses(buses, 'kalmunai', 'oluvil', FIXED_NOW);
    const initialAnalysis = analyzeJourneys(initialMatches);

    expect(initialAnalysis.recommendedBus.id).toBe('bus-demo-a');
    expect(initialAnalysis.recommendedBus.remainingWaitMinutes).toBe(5);
    expect(initialAnalysis.recommendedBus.estimatedTravelMinutes).toBe(25);
    expect(initialAnalysis.recommendedBus.totalJourneyMinutes).toBe(30);
    expect(initialAnalysis.recommendedBus.estimatedFareLKR).toBe(80);
    expect(initialAnalysis.cheapestBus.id).toBe('bus-demo-b');
    expect(initialAnalysis.cheapestBus.estimatedFareLKR).toBe(60);
    expect(initialAnalysis.leastCrowdedBus.id).toBe('bus-demo-a');

    // Report 20-minute delay on Express Bus A (counted only once)
    const delayedBuses = buses.map((b) =>
      b.id === 'bus-demo-a' ? { ...b, delayMinutes: 20 } : b
    );
    const delayedMatches = findMatchingBuses(delayedBuses, 'kalmunai', 'oluvil', FIXED_NOW);
    const busA = delayedMatches.find((b) => b.id === 'bus-demo-a');
    expect(busA.remainingWaitMinutes).toBe(25);
    expect(busA.totalJourneyMinutes).toBe(50);

    const delayedAnalysis = analyzeJourneys(delayedMatches);
    expect(delayedAnalysis.recommendedBus.id).toBe('bus-demo-b');
    expect(delayedAnalysis.recommendedBus.totalJourneyMinutes).toBe(35);
    expect(delayedAnalysis.timeSavedMinutes).toBe(15);
    expect(delayedAnalysis.delayedBuses.some((b) => b.id === 'bus-demo-a')).toBe(true);
  });

  it('avoids recommending a Full bus when a non-Full bus is available', () => {
    const buses = createInitialBuses(FIXED_NOW).map((b) =>
      b.id === 'bus-demo-a' ? { ...b, crowdLevel: 'Full' } : b
    );
    const matches = findMatchingBuses(buses, 'kalmunai', 'oluvil', FIXED_NOW);
    const analysis = analyzeJourneys(matches);
    expect(analysis.recommendedBus.id).toBe('bus-demo-b');
    expect(analysis.capacityWarning).toBe(false);
  });

  it('handles empty lists, invalid inputs, and deterministic ties safely', () => {
    expect(findMatchingBuses([], 'kalmunai', 'oluvil', FIXED_NOW)).toEqual([]);
    expect(findMatchingBuses(null, 'kalmunai', 'kalmunai', FIXED_NOW)).toEqual([]);
    expect(findMatchingBuses(createInitialBuses(FIXED_NOW), 'invalid', 'oluvil', FIXED_NOW)).toEqual([]);

    const emptyAnalysis = analyzeJourneys([]);
    expect(emptyAnalysis.recommendedBus).toBeNull();
    expect(emptyAnalysis.timeSavedMinutes).toBe(0);

    const tiedBuses = [
      {
        id: 'bus-z',
        registrationNumber: 'EP-9999',
        name: 'Bus Z',
        type: 'Local',
        routeId: 'route-kalm-akka',
        currentStopIndex: 0,
        scheduledStartTime: FIXED_NOW + 10 * MIN,
        stopOffsets: [0, 5, 10, 15, 20, 27, 35],
        fareMultiplier: 1,
        delayMinutes: 0,
        crowdLevel: 'Low',
        status: 'Scheduled',
      },
      {
        id: 'bus-a',
        registrationNumber: 'EP-8888',
        name: 'Bus A',
        type: 'Local',
        routeId: 'route-kalm-akka',
        currentStopIndex: 0,
        scheduledStartTime: FIXED_NOW + 10 * MIN,
        stopOffsets: [0, 5, 10, 15, 20, 27, 35],
        fareMultiplier: 1,
        delayMinutes: 0,
        crowdLevel: 'Low',
        status: 'Scheduled',
      },
    ];
    const tiedMatches = findMatchingBuses(tiedBuses, 'kalmunai', 'oluvil', FIXED_NOW);
    const tiedAnalysis = analyzeJourneys(tiedMatches);
    expect(tiedAnalysis.recommendedBus.id).toBe('bus-a');
    expect(tiedAnalysis.timeSavedMinutes).toBe(0);
  });

  it('guards against invalid delays, invalid timestamps, and all-Full capacity warning', () => {
    const weirdBuses = [
      {
        id: 'bus-weird',
        registrationNumber: 'EP-1111',
        name: 'Weird Delay Bus',
        type: 'Local',
        routeId: 'route-kalm-akka',
        currentStopIndex: 0,
        scheduledStartTime: FIXED_NOW + 10 * MIN,
        stopOffsets: [0, 5, 10, 15, 20, 27, 35],
        fareMultiplier: 1,
        delayMinutes: Number.NaN,
        crowdLevel: 'Full',
        status: 'Scheduled',
      },
      {
        id: 'bus-bad-ts',
        registrationNumber: 'EP-2222',
        name: 'Bad Timestamp Bus',
        type: 'Local',
        routeId: 'route-kalm-akka',
        currentStopIndex: 0,
        scheduledStartTime: Number.NaN,
        stopOffsets: [0, 5, 10, 15, 20, 27, 35],
        fareMultiplier: 1,
        delayMinutes: 0,
        crowdLevel: 'Low',
        status: 'Scheduled',
      },
    ];

    const matches = findMatchingBuses(weirdBuses, 'kalmunai', 'oluvil', FIXED_NOW);
    expect(matches.map((b) => b.id)).toEqual(['bus-weird']);
    expect(Number.isFinite(matches[0].totalJourneyMinutes)).toBe(true);
    expect(matches[0].delayMinutes).toBe(0);

    const analysis = analyzeJourneys(matches);
    expect(analysis.capacityWarning).toBe(true);
    expect(analysis.recommendedBus.id).toBe('bus-weird');
    expect(analysis.timeSavedMinutes).toBe(0);
  });
});

