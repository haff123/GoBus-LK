import { describe, expect, it, vi } from 'vitest';
import { createInitialBuses } from '../data/busData';
import { runRuleBasedAssistant } from '../utils/assistant';
import { askJourneyAssistant } from '../services/aiService';

const FIXED_NOW = 1_780_000_000_000;

describe('GoBus AI Journey Assistant', () => {
  it('answers natural-language route search using deterministic calculations', () => {
    const buses = createInitialBuses(FIXED_NOW);
    const res = runRuleBasedAssistant('How can I travel from Kalmunai to Oluvil?', {
      buses,
      nowMs: FIXED_NOW,
    });
    expect(res.mode).toBe('rule-based');
    expect(res.text).toContain('Express Bus A');
    expect(res.text).toContain('30 min total');
    expect(res.text).toContain('LKR 80');
    expect(res.actionRoute).toBe('/find-bus?from=kalmunai&to=oluvil');
  });

  it('answers cheapest and least crowded queries accurately', () => {
    const buses = createInitialBuses(FIXED_NOW);
    const cheap = runRuleBasedAssistant('Find the cheapest bus from Kalmunai to Oluvil', {
      buses,
      nowMs: FIXED_NOW,
    });
    expect(cheap.text).toContain('Local Bus B');
    expect(cheap.text).toContain('LKR 60');

    const calm = runRuleBasedAssistant('Which bus is less crowded?', {
      buses,
      fromStopId: 'kalmunai',
      toStopId: 'oluvil',
      nowMs: FIXED_NOW,
    });
    expect(calm.text).toContain('Express Bus A');
    expect(calm.text).toContain('Low');
  });

  it('reflects driver delay updates in subsequent assistant responses', () => {
    const delayedBuses = createInitialBuses(FIXED_NOW).map((b) =>
      b.id === 'bus-demo-a' ? { ...b, delayMinutes: 20 } : b
    );
    const delayRes = runRuleBasedAssistant('Are there any delayed buses?', {
      buses: delayedBuses,
      fromStopId: 'kalmunai',
      toStopId: 'oluvil',
      nowMs: FIXED_NOW,
    });
    expect(delayRes.text).toContain('Express Bus A has a 20-minute delay');
    expect(delayRes.text).toContain('Local Bus B');
  });

  it('asks for clarification when locations are missing', () => {
    const buses = createInitialBuses(FIXED_NOW);
    const res = runRuleBasedAssistant('What is the fastest available bus?', {
      buses,
      nowMs: FIXED_NOW,
    });
    expect(res.intent).toBe('clarification');
    expect(res.text).toContain('starting stop');
  });

  it('falls back to rule-based assistant when /api/assistant fails', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockRejectedValueOnce(new Error('Network unavailable'));

    const buses = createInitialBuses(FIXED_NOW);
    const res = await askJourneyAssistant('Fastest bus from Kalmunai to Oluvil', {
      buses,
      nowMs: FIXED_NOW,
    });

    expect(res.mode).toBe('rule-based');
    expect(res.text).toContain('Express Bus A');
    fetchSpy.mockRestore();
  });

  it('rejects empty messages and handles unsupported questions cleanly', async () => {
    const buses = createInitialBuses(FIXED_NOW);
    const emptyRes = runRuleBasedAssistant('   ', { buses, nowMs: FIXED_NOW });
    expect(emptyRes.intent).toBe('clarification');

    const unsupportedRes = runRuleBasedAssistant('Tell me a joke about trains', {
      buses,
      nowMs: FIXED_NOW,
    });
    expect(unsupportedRes.intent).toBe('unsupported');

    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({ ok: false, status: 500 });

    const arrivalRes = await askJourneyAssistant(
      'When will the next bus arrive from Kalmunai to Oluvil?',
      { buses, nowMs: FIXED_NOW }
    );
    expect(arrivalRes.mode).toBe('rule-based');
    expect(arrivalRes.text).toContain('Express Bus A');
    fetchSpy.mockRestore();
  });
});

