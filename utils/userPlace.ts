import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Coordinates } from './geo';

export const PLACE_KEY = 'sessly_user_place';

export type UserPlace = {
  status: 'granted' | 'denied';
  latitude?: number;
  longitude?: number;
  city?: string;
};

export function parseUserPlace(raw: string | null): UserPlace | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as UserPlace;
    if (value?.status !== 'granted' && value?.status !== 'denied') return null;
    return value;
  } catch {
    return null;
  }
}

async function readRaw(): Promise<string | null> {
  try {
    if (Platform.OS === 'web') return localStorage.getItem(PLACE_KEY);
    return await AsyncStorage.getItem(PLACE_KEY);
  } catch {
    return null;
  }
}

export async function readUserPlace(): Promise<UserPlace | null> {
  return parseUserPlace(await readRaw());
}

export async function writeUserPlace(place: UserPlace): Promise<void> {
  const raw = JSON.stringify(place);
  try {
    if (Platform.OS === 'web') localStorage.setItem(PLACE_KEY, raw);
    else await AsyncStorage.setItem(PLACE_KEY, raw);
  } catch {
    /* Private mode can block storage. The session still works. */
  }
}

type GeoError = { code?: number };

function webPosition(): Promise<Coordinates> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(Object.assign(new Error('unavailable'), { code: 2 }));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => resolve({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      }),
      (error) => reject(error),
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 },
    );
  });
}

async function webPermission(): Promise<'granted' | 'denied' | 'prompt'> {
  const permissions = (navigator as Navigator & { permissions?: { query: (q: { name: string }) => Promise<{ state: string }> } }).permissions;
  if (!permissions?.query) return 'prompt';
  try {
    const status = await permissions.query({ name: 'geolocation' });
    if (status.state === 'granted' || status.state === 'denied') return status.state;
  } catch {
    /* Some browsers reject the geolocation permission name. */
  }
  return 'prompt';
}

/**
 * Asks the browser or the system. A refusal is remembered.
 * Returns null when location is unavailable, without treating that as a refusal.
 */
export async function requestUserPlace(): Promise<UserPlace | null> {
  if (Platform.OS === 'web') {
    try {
      const coords = await webPosition();
      const place: UserPlace = { status: 'granted', ...coords };
      await writeUserPlace(place);
      return place;
    } catch (error) {
      const denied = (error as GeoError)?.code === 1;
      if (denied) {
        const place: UserPlace = { status: 'denied' };
        await writeUserPlace(place);
        return place;
      }
      return readUserPlace();
    }
  }

  const Location = await import('expo-location');
  const permission = await Location.requestForegroundPermissionsAsync();
  if (permission.status !== 'granted') {
    const place: UserPlace = { status: 'denied' };
    await writeUserPlace(place);
    return place;
  }
  try {
    const current = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    const place: UserPlace = {
      status: 'granted',
      latitude: current.coords.latitude,
      longitude: current.coords.longitude,
    };
    await writeUserPlace(place);
    return place;
  } catch {
    return (await readUserPlace()) || { status: 'granted' };
  }
}

/**
 * Uses a position only when permission was already granted.
 * Never opens the permission dialog.
 */
export async function restoreUserPlace(): Promise<UserPlace | null> {
  const stored = await readUserPlace();
  if (stored?.status === 'denied') return stored;

  if (Platform.OS === 'web') {
    const permission = await webPermission();
    if (permission === 'denied') {
      const place: UserPlace = { status: 'denied' };
      await writeUserPlace(place);
      return place;
    }
    if (permission !== 'granted' && stored?.status !== 'granted') return stored;
    try {
      const coords = await webPosition();
      const place: UserPlace = { status: 'granted', ...coords, city: stored?.city };
      await writeUserPlace(place);
      return place;
    } catch {
      return stored?.status === 'granted' ? stored : null;
    }
  }

  const Location = await import('expo-location');
  const permission = await Location.getForegroundPermissionsAsync();
  if (permission.status === 'denied') {
    const place: UserPlace = { status: 'denied' };
    await writeUserPlace(place);
    return place;
  }
  if (permission.status !== 'granted') return stored;
  try {
    const current = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    const place: UserPlace = {
      status: 'granted',
      latitude: current.coords.latitude,
      longitude: current.coords.longitude,
      city: stored?.city,
    };
    await writeUserPlace(place);
    return place;
  } catch {
    return stored?.status === 'granted' ? stored : null;
  }
}
