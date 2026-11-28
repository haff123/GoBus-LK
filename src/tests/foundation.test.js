import { describe, expect, it } from 'vitest';
import { getAvailableLocations, getSampleBuses, searchSampleBuses } from '../services/transitService';

describe('GoBus LK Phase 01 Foundation', () => {
  it('provides the 6 Eastern Province corridor locations', () => {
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

  it('loads clearly labelled sample bus data', () => {
    const buses = getSampleBuses();
    expect(buses.length).toBeGreaterThan(0);
    expect(buses.every((bus) => bus.isSample === true)).toBe(true);
  });

  it('matches buses along a valid route segment', () => {
    const results = searchSampleBuses('Oluvil', 'Batticaloa');
    expect(results.length).toBeGreaterThan(0);
    expect(results[0]).toHaveProperty('estimatedDuration');
    expect(results[0]).toHaveProperty('estimatedFare');
  });
});

