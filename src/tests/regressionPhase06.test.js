import { describe, expect, it, vi } from 'vitest';
import { createInitialBuses } from '../data/busData';
import {
  isValidBusRecord,
  validateBusUpdate,
  validateDelayInput,
} from '../utils/validators';
import {
  loadBusesFromStorage,
  saveBusesToStorage,
} from '../services/localTransitRepository';
import { evaluateBusFreshness } from '../utils/dataFreshness';
import { analyzeJourneys, findMatchingBuses } from '../utils/transitEngine';
import { runRuleBasedAssistant } from '../utils/assistant';
import { askJourneyAssistant } from '../services/aiService';

const FIXED_NOW = 1_780_000_000_000;
const MIN = 60 * 1000;

describe('GoBus LK 2.0 — Phase 06 Regression Suite', () => {
  it('rejects invalid bus IDs, invalid status transitions, and restarting terminal journeys', () => {
    const buses = createInitialBuses(FIXED_NOW);
    const busA = buses.find((b) => b.id === 'bus-demo-a');

    expect(validateBusUpdate(null, { status: 'Active' }).ok).toBe(false);
    expect(validateBusUpdate(busA, { status: 'Completed' }).ok).toBe(false); // Scheduled -> Completed invalid
    expect(validateBusUpdate({ ...busA, status: 'Completed' }, { status: 'Active' }).ok).toBe(false);
    expect(validateBusUpdate({ ...busA, status: 'Cancelled' }, { status: 'Active' }).ok).toBe(false);
    expect(validateBusUpdate({ ...busA, status: 'Active' }, { status: 'Completed' }).ok).toBe(true);
  });

  it('rejects out-of-range or backward active stop indices and invalid/negative delays', () => {
    const buses = createInitialBuses(FIXED_NOW);
    const activeBus = { ...buses[0], status: 'Active', currentStopIndex: 2 };

    expect(validateBusUpdate(activeBus, { currentStopIndex: 1 }).ok).toBe(false); // backward
    expect(validateBusUpdate(activeBus, { currentStopIndex: 99 }).ok).toBe(false); // out of bounds
    expect(validateBusUpdate(activeBus, { currentStopIndex: 3 }).ok).toBe(true);

    expect(validateDelayInput(-5).ok).toBe(false);
    expect(validateDelayInput(200).ok).toBe(false);
    expect(validateDelayInput('abc').ok).toBe(false);
    expect(validateDelayInput(20).value).toBe(20);
  });

  it('treats delay as total reported delay without accumulating across updates', () => {
    const buses = createInitialBuses(FIXED_NOW).map((b) =>
      b.id === 'bus-demo-a' ? { ...b, delayMinutes: 20 } : b
    );
    const matches = findMatchingBuses(buses, 'kalmunai', 'oluvil', FIXED_NOW);
    const busA = matches.find((b) => b.id === 'bus-demo-a');
    expect(busA.remainingWaitMinutes).toBe(25);
    expect(busA.totalJourneyMinutes).toBe(50);
  });

  it('handles corrupted LocalStorage JSON and storage write failures safely', () => {
    const badStorage = {
      getItem: () => '{invalid-json',
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    };

    const loadRes = loadBusesFromStorage(badStorage);
    expect(loadRes.ok).toBe(false);
    expect(loadRes.buses.length).toBeGreaterThanOrEqual(10);
    expect(loadRes.warning).toContain('unavailable');

    const saveRes = saveBusesToStorage(loadRes.buses, badStorage);
    expect(saveRes.ok).toBe(false);
    expect(saveRes.warning).toContain('Unable to save');
  });

  it('excludes expired active buses beyond the 5-minute boarding grace period', () => {
    const expiredActiveBus = {
      ...createInitialBuses(FIXED_NOW)[0],
      status: 'Active',
      currentStopIndex: 0,
      scheduledStartTime: FIXED_NOW - 10 * MIN,
      delayMinutes: 0,
    };
    const matches = findMatchingBuses([expiredActiveBus], 'kalmunai', 'oluvil', FIXED_NOW);
    expect(matches).toEqual([]);
  });

  it('evaluates stale vs recent bus data freshness accurately', () => {
    const recentBus = { ...createInitialBuses(FIXED_NOW)[0], status: 'Active', lastUpdated: FIXED_NOW - 2 * MIN };
    const staleBus = { ...createInitialBuses(FIXED_NOW)[0], status: 'Active', lastUpdated: FIXED_NOW - 45 * MIN };

    expect(evaluateBusFreshness(recentBus, FIXED_NOW).status).toBe('Recent update');
    expect(evaluateBusFreshness(staleBus, FIXED_NOW).status).toBe('Stale update');
  });

  it('excludes Full buses from non-full time-saving comparisons and handles single-bus/equal-time cases', () => {
    const base = createInitialBuses(FIXED_NOW);
    const busA = { ...base.find((b) => b.id === 'bus-demo-a'), crowdLevel: 'Low' }; // 30m
    const busFull = { ...base.find((b) => b.id === 'bus-demo-b'), crowdLevel: 'Full', scheduledStartTime: FIXED_NOW + 12 * MIN }; // 32m Full

    const matches = findMatchingBuses([busA, busFull], 'kalmunai', 'oluvil', FIXED_NOW);
    const analysis = analyzeJourneys(matches);
    expect(analysis.recommendedBus.id).toBe('bus-demo-a');
    expect(analysis.timeSavedMinutes).toBe(0); // Must not compare savings against unsuitable Full bus

    const singleAnalysis = analyzeJourneys([matches[0]]);
    expect(singleAnalysis.timeSavedMinutes).toBe(0);
    expect(singleAnalysis.reason).toContain('only available direct bus');
  });

  it('rejects unsupported assistant destinations instead of reusing the selected route', async () => {
    const buses = createInitialBuses(FIXED_NOW);
    const res = runRuleBasedAssistant('How do I get to London?', {
      buses,
      fromStopId: 'kalmunai',
      toStopId: 'oluvil',
      nowMs: FIXED_NOW,
    });
    expect(res.intent).toBe('unsupported_location');
    expect(res.text).toContain('London');
    expect(res.text).toContain('not supported');
    expect(res.actionRoute).toBeNull();

    // Verify no unnecessary fetch is made when external AI is disabled
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const aiRes = await askJourneyAssistant('Fastest bus from Kalmunai to Oluvil', {
      buses,
      nowMs: FIXED_NOW,
      useExternalApi: false,
    });
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(aiRes.mode).toBe('rule-based');
    fetchSpy.mockRestore();
  });

  it('accepts optional future GPS fields without breaking existing bus validation', () => {
    const busWithGps = {
      ...createInitialBuses(FIXED_NOW)[0],
      latitude: 7.4167,
      longitude: 81.8167,
      accuracyMeters: 15,
      locationUpdatedAt: FIXED_NOW,
      locationSource: 'foreground-gps',
    };
    expect(isValidBusRecord(busWithGps)).toBe(true);
    expect(isValidBusRecord({ ...busWithGps, accuracyMeters: -10 })).toBe(false);
  });
});

