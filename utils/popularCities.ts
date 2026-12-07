/**
 * City suggestions for the search field.
 *
 * The live source is GET {api}/cities/popular/?q=&limit=8, which sessly-b does
 * not serve yet. Until it does, suggestions are the distinct cities on the
 * salons already loaded, ordered by how many salons use that name.
 * A pick is reported with POST {api}/cities/popular/ {"city": "..."} and
 * ignored when that route is missing.
 */

export type PopularCity = {
  city: string;
  business_count: number;
  picks: number;
  score: number;
};

const POPULAR_PATH = '/cities/popular/';

let endpointState: 'unknown' | 'ok' | 'missing' = 'unknown';

export function resetPopularCitySourceForTests(): void {
  endpointState = 'unknown';
}

export function foldCity(value: string): string {
  return value
    .replace(/[łŁ]/g, 'l')
    .toLocaleLowerCase('pl')
    .normalize('NFD')
    .replace(/\p{M}/gu, '');
}

export function rankCities(names: readonly string[]): PopularCity[] {
  const counts = new Map<string, number>();
  for (const raw of names) {
    const city = raw.trim();
    if (!city) continue;
    counts.set(city, (counts.get(city) || 0) + 1);
  }
  return [...counts.entries()]
    .map(([city, business_count]) => ({
      city,
      business_count,
      picks: 0,
      score: business_count,
    }))
    .sort((a, b) => b.score - a.score || a.city.localeCompare(b.city, 'pl'));
}

export function filterPopularCities(cities: readonly PopularCity[], query: string, limit = 8): PopularCity[] {
  const needle = foldCity(query.trim());
  const matched = needle
    ? cities.filter((item) => foldCity(item.city).includes(needle))
    : cities;
  return matched.slice(0, limit);
}

export function parsePopularCities(payload: unknown): PopularCity[] | null {
  const rows = Array.isArray(payload)
    ? payload
    : payload && typeof payload === 'object' && Array.isArray((payload as { results?: unknown }).results)
      ? (payload as { results: unknown[] }).results
      : null;
  if (!rows) return null;
  const parsed: PopularCity[] = [];
  for (const row of rows) {
    if (typeof row === 'string') {
      const city = row.trim();
      if (!city) continue;
      parsed.push({ city, business_count: 0, picks: 0, score: 0 });
      continue;
    }
    if (!row || typeof row !== 'object') continue;
    const record = row as { city?: unknown; business_count?: unknown; picks?: unknown; score?: unknown };
    const city = typeof record.city === 'string' ? record.city.trim() : '';
    if (!city) continue;
    const business_count = Number(record.business_count) || 0;
    const picks = Number(record.picks) || 0;
    const score = Number.isFinite(Number(record.score)) ? Number(record.score) : business_count + picks;
    parsed.push({ city, business_count, picks, score });
  }
  return parsed;
}

function popularUrl(apiBase: string, query: string, limit: number): string {
  const root = apiBase.replace(/\/+$/, '');
  const params = new URLSearchParams({ q: query, limit: String(limit) });
  return `${root}${POPULAR_PATH}?${params.toString()}`;
}

export async function loadPopularCities(
  apiBase: string,
  names: readonly string[],
  query: string,
  limit = 8,
): Promise<PopularCity[]> {
  const fallback = () => filterPopularCities(rankCities(names), query, limit);
  if (endpointState === 'missing' || !apiBase) return fallback();
  try {
    const response = await fetch(popularUrl(apiBase, query.trim(), limit), {
      headers: { Accept: 'application/json' },
    });
    if (response.status === 404 || response.status === 405) {
      endpointState = 'missing';
      return fallback();
    }
    if (!response.ok) return fallback();
    const parsed = parsePopularCities(await response.json());
    if (!parsed) return fallback();
    endpointState = 'ok';
    return parsed.slice(0, limit);
  } catch {
    return fallback();
  }
}

export function recordCityPick(apiBase: string, city: string): void {
  const name = city.trim();
  if (!name || !apiBase || endpointState === 'missing') return;
  void fetch(`${apiBase.replace(/\/+$/, '')}${POPULAR_PATH}`, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({ city: name }),
  }).then((response) => {
    if (response.status === 404 || response.status === 405) endpointState = 'missing';
    else if (response.ok) endpointState = 'ok';
  }).catch(() => {});
}
