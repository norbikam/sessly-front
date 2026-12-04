import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Coordinates } from './geo';

export const PLACE_KEY = 'sessly_user_place';

/** A cached fix from the last few minutes is enough for salon distance. */
export const GEO_MAX_AGE_MS = 600_000;
/**
 * Chrome starts the Geolocation timeout while the permission prompt is still
 * open. Eight seconds expires before a person can click Allow, and the later
 * success is dropped. Keep the request alive for the whole prompt.
 */
export const GEO_PROMPT_TIMEOUT_MS = 120_000;
/** No dialog when permission is already granted, so the fix itself can be shorter. */
export const GEO_FIX_TIMEOUT_MS = 20_000;

export type UserPlace = {
  status: 'granted' | 'denied';
  latitude?: number;
  longitude?: number;
  city?: string;
};

export type WebPermission = 'granted' | 'denied' | 'prompt';

export function geolocationRequestOptions(permission: WebPermission): PositionOptions {
  return {
    enableHighAccuracy: false,
    timeout: permission === 'prompt' ? GEO_PROMPT_TIMEOUT_MS : GEO_FIX_TIMEOUT_MS,
    maximumAge: GEO_MAX_AGE_MS,
  };
}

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

type PlaceListener = (place: UserPlace | null) => void;
const listeners = new Set<PlaceListener>();

export function subscribeUserPlace(listener: PlaceListener): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

function publish(place: UserPlace | null) {
  for (const listener of listeners) listener(place);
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
  publish(place);
}

export async function clearUserPlace(): Promise<void> {
  try {
    if (Platform.OS === 'web') localStorage.removeItem(PLACE_KEY);
    else await AsyncStorage.removeItem(PLACE_KEY);
  } catch {
    /* Private mode can block storage. */
  }
  publish(null);
}

type GeoError = { code?: number };

function permissionFromState(state: string | undefined): WebPermission {
  if (state === 'granted' || state === 'denied') return state;
  return 'prompt';
}

async function webPermissionStatus(): Promise<PermissionStatus | null> {
  if (typeof navigator === 'undefined' || !navigator.permissions?.query) return null;
  try {
    return await navigator.permissions.query({ name: 'geolocation' });
  } catch {
    /* Some browsers reject the geolocation permission name. */
    return null;
  }
}

export async function readWebPermission(): Promise<WebPermission> {
  const status = await webPermissionStatus();
  return permissionFromState(status?.state);
}

/** Fires when the browser permission changes, including after "Reset permissions". */
export function watchWebPermission(onChange: (permission: WebPermission) => void): () => void {
  if (Platform.OS !== 'web') return () => undefined;
  let status: PermissionStatus | null = null;
  let stopped = false;
  const handle = () => {
    if (stopped || !status) return;
    onChange(permissionFromState(status.state));
  };
  void webPermissionStatus().then((next) => {
    if (stopped || !next) return;
    status = next;
    status.addEventListener?.('change', handle);
    status.onchange = handle;
  }).catch(() => undefined);
  return () => {
    stopped = true;
    status?.removeEventListener?.('change', handle);
    if (status) status.onchange = null;
  };
}

function webPosition(options: PositionOptions): Promise<Coordinates> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(Object.assign(new Error('unavailable'), { code: 2 }));
      return;
    }
    let settled = false;
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coords = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        };
        if (settled) {
          // The browser can still deliver a fix after its own timeout. Keep it.
          void writeUserPlace({ status: 'granted', ...coords });
          return;
        }
        settled = true;
        resolve(coords);
      },
      (error) => {
        if (settled) return;
        settled = true;
        reject(error);
      },
      options,
    );
  });
}

/**
 * Asks the browser or the system. A refusal is remembered.
 * Returns null when location is unavailable, without treating that as a refusal.
 */
export async function requestUserPlace(): Promise<UserPlace | null> {
  if (Platform.OS === 'web') {
    const permission = await readWebPermission();
    try {
      const coords = await webPosition(geolocationRequestOptions(permission));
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

async function restoreWebPlace(stored: UserPlace | null): Promise<UserPlace | null> {
  const permission = await readWebPermission();
  // A saved refusal is only valid while the browser still says "denied".
  // "Reset permissions" returns the site to "prompt" and must show the button again.
  if (permission === 'prompt' || permission === 'granted') {
    if (stored?.status === 'denied') {
      await clearUserPlace();
      stored = null;
    }
  }
  if (permission === 'prompt') {
    return stored?.status === 'granted' ? stored : null;
  }
  if (permission === 'denied') {
    const place: UserPlace = { status: 'denied' };
    await writeUserPlace(place);
    return place;
  }
  try {
    const coords = await webPosition(geolocationRequestOptions('granted'));
    const place: UserPlace = { status: 'granted', ...coords, city: stored?.city };
    await writeUserPlace(place);
    return place;
  } catch {
    return stored?.status === 'granted' ? stored : null;
  }
}

async function restoreNativePlace(stored: UserPlace | null): Promise<UserPlace | null> {
  const Location = await import('expo-location');
  const permission = await Location.getForegroundPermissionsAsync();
  if (permission.status !== 'granted' && permission.status !== 'denied' && stored?.status === 'denied') {
    await clearUserPlace();
    stored = null;
  }
  if (permission.status === 'denied') {
    const place: UserPlace = { status: 'denied' };
    await writeUserPlace(place);
    return place;
  }
  if (permission.status !== 'granted') return stored?.status === 'granted' ? stored : null;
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

/**
 * Uses a position only when permission was already granted.
 * Never opens the permission dialog.
 */
export async function restoreUserPlace(): Promise<UserPlace | null> {
  const stored = await readUserPlace();
  if (Platform.OS === 'web') return restoreWebPlace(stored);
  return restoreNativePlace(stored);
}
