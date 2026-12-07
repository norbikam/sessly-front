import assert from 'node:assert/strict';
import test from 'node:test';
import {
  filterPopularCities,
  foldCity,
  loadPopularCities,
  parsePopularCities,
  rankCities,
  resetPopularCitySourceForTests,
} from './popularCities';

test('fold ignores Polish accents and ł', () => {
  assert.equal(foldCity('Słupsk'), 'slupsk');
  assert.equal(foldCity('Gdańsk'), 'gdansk');
});

test('more salons rank a city higher, then Polish alphabet', () => {
  const ranked = rankCities(['Słupsk', 'Gdańsk', 'Słupsk', 'Warszawa', 'Gdańsk', 'Gdańsk', '']);
  assert.deepEqual(ranked.map((item) => [item.city, item.business_count, item.score]), [
    ['Gdańsk', 3, 3],
    ['Słupsk', 2, 2],
    ['Warszawa', 1, 1],
  ]);
});

test('an empty query shows the top cities and a partial name filters', () => {
  const ranked = rankCities(['Słupsk', 'Gdańsk', 'Sopot']);
  assert.deepEqual(filterPopularCities(ranked, '', 2).map((item) => item.city), ['Gdańsk', 'Słupsk']);
  assert.deepEqual(filterPopularCities(ranked, 'sł', 8).map((item) => item.city), ['Słupsk']);
  assert.deepEqual(filterPopularCities(ranked, 'zz', 8), []);
});

test('the popular endpoint order is kept', () => {
  const parsed = parsePopularCities({
    results: [
      { city: 'Słupsk', business_count: 1, picks: 9, score: 10 },
      { city: 'Gdańsk', business_count: 4, picks: 0, score: 4 },
    ],
  });
  assert.deepEqual(parsed?.map((item) => item.city), ['Słupsk', 'Gdańsk']);
  assert.equal(parsed?.[0].score, 10);
});

test('a missing popular endpoint falls back to salon counts', async () => {
  resetPopularCitySourceForTests();
  const original = globalThis.fetch;
  globalThis.fetch = (async () => new Response('missing', { status: 404 })) as typeof fetch;
  try {
    const rows = await loadPopularCities('https://api.sessly.pl/api', ['Słupsk', 'Słupsk', 'Gdańsk'], '', 8);
    assert.deepEqual(rows.map((item) => item.city), ['Słupsk', 'Gdańsk']);
    assert.equal(rows[0].business_count, 2);
    const again = await loadPopularCities('https://api.sessly.pl/api', ['Słupsk'], 'gda', 8);
    assert.deepEqual(again.map((item) => item.city), []);
  } finally {
    globalThis.fetch = original;
    resetPopularCitySourceForTests();
  }
});
