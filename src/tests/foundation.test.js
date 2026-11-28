import { describe, expect, it } from 'vitest';
import { getAvailableLocations, getSampleBuses, searchSampleBuses } from '../services/transitService';

describe('GoBus LK Foundation & Data Services', () => {
  it('provides the Eastern Province corridor locations', () => {
    const locations = getAvailableLocations();
    const names = locations.map((loc) => loc.name);
    expect(names).toEqual(
      expect.arrayContaining([
        'Kalmunai',
        'Sainthamaruthu',
        'Oluvil',
        'Akkaraipattu',
        'Sammanthurai',
        'Batticaloa',
      ])
    );
  });

  it('loads clearly labelled demonstration bus data', () => {
    const buses = getSampleBuses();
    expect(buses.length).toBeGreaterThanOrEqual(10);
    expect(buses.every((bus) => bus.isDemo === true)).toBe(true);
  });

  it('matches buses along a valid route segment', () => {
    const results = searchSampleBuses('kalmunai', 'oluvil');
    expect(results.length).toBeGreaterThan(0);
    expect(results[0]).toHaveProperty('estimatedTravelMinutes');
    expect(results[0]).toHaveProperty('estimatedFareLKR');
  });
});
