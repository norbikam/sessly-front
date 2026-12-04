export type Coordinates = { latitude: number; longitude: number };

export function distanceKm(origin: Coordinates, target: Coordinates): number {
  const radians = (value: number) => (value * Math.PI) / 180;
  const latitudeDelta = radians(target.latitude - origin.latitude);
  const longitudeDelta = radians(target.longitude - origin.longitude);
  const a = Math.sin(latitudeDelta / 2) ** 2
    + Math.cos(radians(origin.latitude))
    * Math.cos(radians(target.latitude))
    * Math.sin(longitudeDelta / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** Polish distance, e.g. 1,2 km or 800 m. */
export function formatKm(km: number): string {
  if (!Number.isFinite(km) || km < 0) return '';
  if (km < 1) return `${Math.max(1, Math.round(km * 1000))} m`;
  const digits = km < 10 ? 1 : 0;
  return `${km.toLocaleString('pl-PL', { minimumFractionDigits: digits, maximumFractionDigits: digits })} km`;
}

export function nearestCity<T extends { city?: string | null; latitude?: number | null; longitude?: number | null }>(
  origin: Coordinates,
  places: T[],
): string | null {
  let best: { city: string; km: number } | null = null;
  for (const place of places) {
    const city = (place.city || '').trim();
    if (!city || place.latitude == null || place.longitude == null) continue;
    const km = distanceKm(origin, {
      latitude: Number(place.latitude),
      longitude: Number(place.longitude),
    });
    if (!best || km < best.km) best = { city, km };
  }
  return best?.city || null;
}

export function citiesWithUserFirst(cities: string[], userCity?: string | null): string[] {
  const unique = [...new Set(cities.map((city) => city.trim()).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, 'pl'));
  const preferred = (userCity || '').trim();
  if (!preferred) return unique;
  return [preferred, ...unique.filter((city) => city.localeCompare(preferred, 'pl', { sensitivity: 'accent' }) !== 0)];
}
