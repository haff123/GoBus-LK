import { describe, expect, it } from 'vitest';
import { createInitialBuses } from '../data/busData';
import { submitCommunityReport } from '../services/communityService';
import { translateKey } from '../i18n/translations';
import { runRuleBasedAssistant } from '../utils/assistant';

const NOW = 1_780_000_000_000;

describe('Phase 13 — Community Reporting & Multilingual Assistant', () => {
  it('validates community reports, rejects duplicates, and enforces description length', () => {
    const first = submitCommunityReport({
      existingReports: [],
      tripId: 'bus-demo-a',
      reportType: 'Bus is delayed',
      description: 'Traffic near junction',
      nowMs: NOW,
    });
    expect(first.ok).toBe(true);
    expect(first.report.verificationStatus).toBe('Unconfirmed');

    const dup = submitCommunityReport({
      existingReports: first.reports,
      tripId: 'bus-demo-a',
      reportType: 'Bus is delayed',
      nowMs: NOW + 60000,
    });
    expect(dup.ok).toBe(false);

    const tooLong = submitCommunityReport({
      existingReports: [],
      stopId: 'kalmunai',
      reportType: 'Road disruption',
      description: 'x'.repeat(245),
      nowMs: NOW,
    });
    expect(tooLong.ok).toBe(false);
  });

  it('translates UI keys and falls back to English for missing keys', () => {
    expect(translateKey('ta', 'nav.home')).toBe('முகப்பு');
    expect(translateKey('si', 'nav.home')).toBe('මුල් පිටුව');
    expect(translateKey('unknown', 'nav.home')).toBe('Home');
  });

  it('answers Tamil and Sinhala transit queries using deterministic calculations', () => {
    const buses = createInitialBuses(NOW);

    const taRes = runRuleBasedAssistant(
      'கல்முனையிலிருந்து ஒலுவிலுக்கு அடுத்த பேருந்து எப்போது வரும்?',
      { buses, nowMs: NOW }
    );
    expect(taRes.mode).toBe('rule-based');
    expect(taRes.text).toContain('Express Bus A');
    expect(taRes.actionRoute).toBe('/find-bus?from=kalmunai&to=oluvil');

    const siRes = runRuleBasedAssistant(
      'කල්මුණේ සිට ඔලුවිල් දක්වා ඊළඟ බස් රථය පැමිණෙන්නේ කීයටද?',
      { buses, nowMs: NOW }
    );
    expect(siRes.mode).toBe('rule-based');
    expect(siRes.text).toContain('Express Bus A');
    expect(siRes.actionRoute).toBe('/find-bus?from=kalmunai&to=oluvil');
  });
});

