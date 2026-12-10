import { findNearestCity, haversineKm } from '../src/Utils/location';

describe('GPS City Pinpointing Helpers', () => {
  const cities = [
    { id: 1, name: 'Bengaluru', state: 'Karnataka', latitude: 12.9716, longitude: 77.5946 },
    { id: 2, name: 'Mumbai', state: 'Maharashtra', latitude: 19.076, longitude: 72.8777 },
    { id: 3, name: 'Delhi', state: 'Delhi', latitude: 28.6139, longitude: 77.209 },
  ];

  test('haversineKm calculates accurate distance', () => {
    const d = haversineKm(12.9784, 77.6408, 12.9716, 77.5946);
    expect(d).toBeGreaterThan(4);
    expect(d).toBeLessThan(7);
  });

  test('findNearestCity pinpoints Bengaluru from Indiranagar coordinates', () => {
    const res = findNearestCity(12.9784, 77.6408, cities);
    expect(res.name).toBe('Bengaluru');
    expect(res.matched).toBe(true);
  });

  test('findNearestCity marks coordinates outside India as unmatched', () => {
    const res = findNearestCity(37.4219983, -122.084, cities);
    expect(res.matched).toBe(false);
  });
});
