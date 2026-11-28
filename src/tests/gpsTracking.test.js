import { describe, expect, it, vi } from 'vitest';
import {
  haversineMeters,
  isValidAccuracy,
  isValidCoordinates,
  mpsToKmh,
  shouldUploadGpsReading,
  validateGpsReading,
} from '../utils/gpsValidation';
import {
  classifyGpsAccuracy,
  classifyLocationFreshness,
  resolveBusLocation,
} from '../utils/locationFreshness';
import {
  isGeolocationSupported,
  mapGeolocationError,
  normalizeGeolocationPosition,
  startGeolocationWatch,
  stopGeolocationWatch,
} from '../services/geolocationService';

const NOW = 1_780_000_000_000;

describe('GPS Validation, Accuracy, Freshness & Geolocation Service (Phase 09)', () => {
  it('validates coordinates, accuracy, optional speed/heading, and speed conversion', () => {
    expect(isValidCoordinates(7.4167, 81.8167)).toBe(true);
    expect(isValidCoordinates(95, 81.8)).toBe(false);
    expect(isValidCoordinates(7.4, -190)).toBe(false);
    expect(isValidAccuracy(18)).toBe(true);
    expect(isValidAccuracy(0)).toBe(false);
    expect(isValidAccuracy(-5)).toBe(false);

    expect(mpsToKmh(10)).toBe(36);
    expect(mpsToKmh(null)).toBeNull();

    expect(haversineMeters(7.4167, 81.8167, 7.4167, 81.8167)).toBe(0);
    expect(haversineMeters(7.4167, 81.8167, 7.298, 81.848)).toBeGreaterThan(10000);
  });

  it('rejects stale, duplicate, and out-of-order readings and enforces throttling', () => {
    const validReading = {
      latitude: 7.4167,
      longitude: 81.8167,
      accuracyMeters: 15,
      speedMps: null,
      headingDegrees: null,
      capturedAt: NOW - 2000,
    };

    expect(validateGpsReading(validReading, NOW).ok).toBe(true);
    expect(validateGpsReading({ ...validReading, capturedAt: NOW - 45000 }, NOW).ok).toBe(false);

    const lastUploaded = {
      latitude: 7.4167,
      longitude: 81.8167,
      capturedAt: NOW - 10000,
      uploadedAt: NOW - 3000,
    };

    // Throttled (<5s)
    expect(
      shouldUploadGpsReading({ lastUploaded, candidate: validReading, nowMs: NOW }).shouldUpload
    ).toBe(false);

    // Duplicate timestamp
    expect(
      shouldUploadGpsReading({
        lastUploaded: { ...lastUploaded, uploadedAt: NOW - 8000 },
        candidate: { ...validReading, capturedAt: lastUploaded.capturedAt },
        nowMs: NOW,
      }).shouldUpload
    ).toBe(false);

    // Significant movement (>=10m) after 5s
    expect(
      shouldUploadGpsReading({
        lastUploaded: { ...lastUploaded, uploadedAt: NOW - 6000 },
        candidate: { ...validReading, latitude: 7.417, capturedAt: NOW - 1000 },
        nowMs: NOW,
      }).shouldUpload
    ).toBe(true);
  });

  it('classifies GPS accuracy, freshness, lease expiry, and location source fallback priority', () => {
    expect(classifyGpsAccuracy(20).category).toBe('Good');
    expect(classifyGpsAccuracy(60).category).toBe('Moderate');
    expect(classifyGpsAccuracy(200).category).toBe('Poor');

    const freshRecord = {
      sharingActive: true,
      latitude: 7.4167,
      longitude: 81.8167,
      accuracyMeters: 20,
      receivedAt: NOW - 10000,
      expiresAt: NOW + 60000,
    };
    expect(classifyLocationFreshness(freshRecord, NOW).status).toBe('Fresh');
    expect(
      classifyLocationFreshness({ ...freshRecord, receivedAt: NOW - 45000 }, NOW).status
    ).toBe('Aging');
    expect(
      classifyLocationFreshness({ ...freshRecord, receivedAt: NOW - 75000 }, NOW).status
    ).toBe('Stale');
    expect(
      classifyLocationFreshness({ ...freshRecord, expiresAt: NOW - 1000 }, NOW).status
    ).toBe('Expired');

    const bus = { id: 'bus-demo-a', status: 'Active', delayMinutes: 0 };
    const stopCoords = { lat: 7.4167, lng: 81.8167 };

    // Fresh GPS wins
    const gpsResolved = resolveBusLocation(bus, freshRecord, stopCoords, NOW);
    expect(gpsResolved.source).toBe('browser_geolocation');
    expect(gpsResolved.isGpsActive).toBe(true);

    // Stopped sharing falls back to driver-reported stop
    const stoppedResolved = resolveBusLocation(
      bus,
      { ...freshRecord, sharingActive: false, latitude: null, longitude: null },
      stopCoords,
      NOW
    );
    expect(stoppedResolved.source).toBe('driver_stop');
    expect(stoppedResolved.isGpsActive).toBe(false);
  });

  it('handles mocked navigator.geolocation lifecycle, errors, and clearWatch cleanup', () => {
    expect(isGeolocationSupported({})).toBe(false);

    const mockNav = {
      geolocation: {
        watchPosition: vi.fn((onSuccess) => {
          onSuccess({
            coords: {
              latitude: 7.4167,
              longitude: 81.8167,
              accuracy: 18,
              speed: null,
              heading: null,
            },
            timestamp: NOW,
          });
          return 42;
        }),
        clearWatch: vi.fn(),
      },
    };

    const readings = [];
    const watchRes = startGeolocationWatch((r) => readings.push(r), () => {}, undefined, mockNav);
    expect(watchRes.ok).toBe(true);
    expect(watchRes.watchId).toBe(42);
    expect(readings[0].speedMps).toBeNull();
    expect(readings[0].headingDegrees).toBeNull();

    stopGeolocationWatch(watchRes.watchId, mockNav);
    expect(mockNav.geolocation.clearWatch).toHaveBeenCalledWith(42);

    expect(mapGeolocationError({ code: 1 }).code).toBe('PERMISSION_DENIED');
    expect(mapGeolocationError({ code: 3 }).code).toBe('TIMEOUT');
    expect(normalizeGeolocationPosition(null)).toBeNull();
  });
});

