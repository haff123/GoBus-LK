import { describe, expect, it } from 'vitest';
import QRCode from 'qrcode';
import { createInitialBuses } from '../data/busData';
import { buildPublicStopUrl, getUpcomingBusesForStop } from '../utils/qrStopUtils';

const FIXED_NOW = 1_780_000_000_000;

describe('Phase 11 — Smart QR Bus Stops', () => {
  it('builds valid public stop URLs and rejects invalid stop IDs', () => {
    expect(buildPublicStopUrl('kalmunai', 'https://gobus-lk.vercel.app')).toBe(
      'https://gobus-lk.vercel.app/stop/kalmunai'
    );
    expect(buildPublicStopUrl('unknown-stop', 'https://gobus-lk.vercel.app')).toBe('');
  });

  it('generates a QR code data URL containing the public stop link', async () => {
    const url = buildPublicStopUrl('kalmunai', 'https://gobus-lk.vercel.app');
    const dataUrl = await QRCode.toDataURL(url);
    expect(dataUrl.startsWith('data:image/png;base64,')).toBe(true);
  });

  it('filters upcoming buses for a stop and optional destination', () => {
    const buses = createInitialBuses(FIXED_NOW);
    const allFromKalmunai = getUpcomingBusesForStop(buses, 'kalmunai', '', FIXED_NOW);
    expect(allFromKalmunai.length).toBeGreaterThanOrEqual(2);

    const toOluvil = getUpcomingBusesForStop(buses, 'kalmunai', 'oluvil', FIXED_NOW);
    expect(toOluvil.some((b) => b.id === 'bus-demo-a')).toBe(true);
    expect(toOluvil.some((b) => b.id === 'bus-kalm-samm-1')).toBe(false);
  });
});

