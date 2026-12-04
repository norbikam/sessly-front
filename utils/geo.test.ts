import assert from 'node:assert/strict';
import test from 'node:test';
import { citiesWithUserFirst, distanceKm, formatKm, nearestCity } from './geo';

test('distance between the same point is zero', () => {
  const here = { latitude: 54.46, longitude: 17.03 };
  assert.ok(distanceKm(here, here) < 0.001);
});

test('format uses Polish comma and kilometres', () => {
  assert.equal(formatKm(1.24), '1,2 km');
  assert.equal(formatKm(12.4), '12 km');
  assert.equal(formatKm(0.8), '800 m');
});

test('nearest city and suggestion order put the user city first', () => {
  const city = nearestCity(
    { latitude: 54.46, longitude: 17.03 },
    [
      { city: 'Gdańsk', latitude: 54.35, longitude: 18.65 },
      { city: 'Słupsk', latitude: 54.46, longitude: 17.03 },
    ],
  );
  assert.equal(city, 'Słupsk');
  assert.deepEqual(citiesWithUserFirst(['Gdańsk', 'Słupsk', 'Słupsk'], city), ['Słupsk', 'Gdańsk']);
});
