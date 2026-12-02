// utils/storage.ts — tokens: SecureStore (native) / session|localStorage (web)
//
// Web cannot move JWTs into HttpOnly cookies without an API change.
// Access tokens are tab-scoped (sessionStorage). Remember-me persists only
// the refresh token in localStorage. Saved browser accounts keep a profile
// label, never a token. Native tokens stay in SecureStore; a SecureStore
// failure drops the value instead of copying it into AsyncStorage.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { User } from '../types/api';
import {
  ACCESS_TOKEN_KEY,
  readWebToken,
  REFRESH_TOKEN_KEY,
  stripWebAccountSecrets,
  writeWebToken,
} from './securityPolicy';

const TOKEN_KEY = ACCESS_TOKEN_KEY;
const USER_KEY = 'user';
const SAVED_ACCOUNTS_KEY = 'sessly_saved_accounts';

let memoryAccessToken: string | null = null;
let memoryRefreshToken: string | null = null;
let sessionOnly = false;

export type SavedAccount = {
  id: string;
  user: User;
  accessToken: string;
  refreshToken: string;
};

const secureOpts = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

async function nativeGet(key: string): Promise<string | null> {
  try {
    const secure = await SecureStore.getItemAsync(key);
    if (secure != null) return secure;
    // One-time migrate from AsyncStorage, then drop the insecure copy.
    const legacy = await AsyncStorage.getItem(key);
    if (!legacy) return null;
    await SecureStore.setItemAsync(key, legacy, secureOpts);
    await AsyncStorage.removeItem(key);
    return legacy;
  } catch {
    // SecureStore unavailable: fail closed. Do not keep JWTs in AsyncStorage.
    await AsyncStorage.removeItem(key).catch(() => undefined);
    return null;
  }
}

async function nativeSet(key: string, value: string): Promise<void> {
  await SecureStore.setItemAsync(key, value, secureOpts);
  await AsyncStorage.removeItem(key);
}

async function nativeDelete(key: string): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(key);
  } catch {
    /* ignore */
  }
  await AsyncStorage.removeItem(key);
}

function webStores() {
  if (typeof window === 'undefined') return null;
  return { session: window.sessionStorage, local: window.localStorage };
}

function webClearTokens(): void {
  const stores = webStores();
  if (!stores) return;
  for (const key of [TOKEN_KEY, REFRESH_TOKEN_KEY]) {
    stores.session.removeItem(key);
    stores.local.removeItem(key);
  }
}

const readSavedAccountsValue = async (): Promise<string | null> => {
  if (Platform.OS === 'web') {
    if (typeof window === 'undefined') return null;
    return window.localStorage.getItem(SAVED_ACCOUNTS_KEY);
  }
  return nativeGet(SAVED_ACCOUNTS_KEY);
};

const writeSavedAccountsValue = async (value: string): Promise<void> => {
  if (Platform.OS === 'web') {
    window.localStorage.setItem(SAVED_ACCOUNTS_KEY, value);
    return;
  }
  await nativeSet(SAVED_ACCOUNTS_KEY, value);
};

export const getSavedAccounts = async (): Promise<SavedAccount[]> => {
  try {
    const raw = await readSavedAccountsValue();
    const accounts: SavedAccount[] = raw ? JSON.parse(raw) : [];
    if (Platform.OS !== 'web') return accounts;
    const stripped = stripWebAccountSecrets(accounts);
    const hadSecrets = accounts.some((account) => account.accessToken || account.refreshToken);
    if (hadSecrets) await writeSavedAccountsValue(JSON.stringify(stripped));
    return stripped;
  } catch {
    return [];
  }
};

export const rememberAccount = async (
  user: User,
  accessToken: string,
  refreshToken: string,
): Promise<SavedAccount[]> => {
  const accounts = await getSavedAccounts();
  const account = Platform.OS === 'web'
    ? { id: String(user.id), user, accessToken: '', refreshToken: '' }
    : { id: String(user.id), user, accessToken, refreshToken };
  const next = [account, ...accounts.filter((item) => item.id !== account.id)].slice(0, 5);
  await writeSavedAccountsValue(JSON.stringify(next));
  return next;
};

export const forgetAccount = async (id: string): Promise<SavedAccount[]> => {
  const next = (await getSavedAccounts()).filter((item) => item.id !== id);
  await writeSavedAccountsValue(JSON.stringify(next));
  return next;
};

export const saveToken = async (
  accessToken: string,
  refreshToken: string,
  persist = true,
): Promise<void> => {
  memoryAccessToken = accessToken;
  memoryRefreshToken = refreshToken;
  sessionOnly = !persist;

  if (!persist) {
    if (Platform.OS === 'web') {
      webClearTokens();
      const stores = webStores();
      if (stores) {
        writeWebToken(stores, TOKEN_KEY, accessToken, false);
        writeWebToken(stores, REFRESH_TOKEN_KEY, refreshToken, false);
      }
    } else {
      await nativeDelete(TOKEN_KEY);
      await nativeDelete(REFRESH_TOKEN_KEY);
    }
    return;
  }

  if (Platform.OS === 'web') {
    const stores = webStores();
    if (!stores) return;
    writeWebToken(stores, TOKEN_KEY, accessToken, true);
    writeWebToken(stores, REFRESH_TOKEN_KEY, refreshToken, true);
  } else {
    await nativeSet(TOKEN_KEY, accessToken);
    await nativeSet(REFRESH_TOKEN_KEY, refreshToken);
  }
};

export const getToken = async (): Promise<string | null> => {
  try {
    if (memoryAccessToken) return memoryAccessToken;
    const stores = webStores();
    const token = Platform.OS === 'web'
      ? (stores ? readWebToken(stores, TOKEN_KEY) : null)
      : await nativeGet(TOKEN_KEY);
    memoryAccessToken = token;
    return token;
  } catch {
    return null;
  }
};

export const getRefreshToken = async (): Promise<string | null> => {
  try {
    if (memoryRefreshToken) return memoryRefreshToken;
    const stores = webStores();
    const token = Platform.OS === 'web'
      ? (stores ? readWebToken(stores, REFRESH_TOKEN_KEY) : null)
      : await nativeGet(REFRESH_TOKEN_KEY);
    memoryRefreshToken = token;
    return token;
  } catch {
    return null;
  }
};

export const updateAccessToken = async (accessToken: string): Promise<void> => {
  memoryAccessToken = accessToken;
  if (Platform.OS === 'web') {
    const stores = webStores();
    if (stores) writeWebToken(stores, TOKEN_KEY, accessToken, false);
    return;
  }
  if (sessionOnly) return;
  await nativeSet(TOKEN_KEY, accessToken);
};

/**
 * Persist the access token and the rotated refresh token together.
 * `previousRefresh` updates a native saved-account copy that still holds
 * the refresh token the API just blacklisted.
 */
export const rotateSessionTokens = async (
  previousRefresh: string,
  accessToken: string,
  refreshToken: string,
): Promise<void> => {
  memoryAccessToken = accessToken;
  memoryRefreshToken = refreshToken;
  if (Platform.OS === 'web') {
    const stores = webStores();
    if (!stores) return;
    writeWebToken(stores, TOKEN_KEY, accessToken, false);
    writeWebToken(stores, REFRESH_TOKEN_KEY, refreshToken, !sessionOnly);
    return;
  }
  if (sessionOnly) return;
  await nativeSet(TOKEN_KEY, accessToken);
  await nativeSet(REFRESH_TOKEN_KEY, refreshToken);
  const accounts = await getSavedAccounts();
  let changed = false;
  const next = accounts.map((account) => {
    if (account.refreshToken !== previousRefresh) return account;
    changed = true;
    return { ...account, accessToken, refreshToken };
  });
  if (changed) await writeSavedAccountsValue(JSON.stringify(next));
};

export const removeToken = async (): Promise<void> => {
  memoryAccessToken = null;
  memoryRefreshToken = null;
  sessionOnly = false;
  if (Platform.OS === 'web') {
    webClearTokens();
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(USER_KEY);
      window.sessionStorage.removeItem(USER_KEY);
    }
  } else {
    await nativeDelete(TOKEN_KEY);
    await nativeDelete(REFRESH_TOKEN_KEY);
    await AsyncStorage.removeItem(USER_KEY);
  }
};

export const saveUserProfile = async (user: User, persist = true): Promise<void> => {
  const raw = JSON.stringify(user);
  if (!persist) {
    if (Platform.OS === 'web') {
      window.localStorage.removeItem(USER_KEY);
      window.sessionStorage.setItem(USER_KEY, raw);
    } else {
      await AsyncStorage.removeItem(USER_KEY);
    }
    return;
  }
  if (Platform.OS === 'web') {
    window.localStorage.setItem(USER_KEY, raw);
    window.sessionStorage.removeItem(USER_KEY);
  } else {
    await AsyncStorage.setItem(USER_KEY, raw);
  }
};

export const getStoredUserProfile = async (): Promise<string | null> => {
  if (Platform.OS === 'web') {
    if (typeof window === 'undefined') return null;
    return (
      window.sessionStorage.getItem(USER_KEY) ||
      window.localStorage.getItem(USER_KEY)
    );
  }
  return AsyncStorage.getItem(USER_KEY);
};

export const clearUserProfile = async (): Promise<void> => {
  if (Platform.OS === 'web') {
    if (typeof window === 'undefined') return;
    window.localStorage.removeItem(USER_KEY);
    window.sessionStorage.removeItem(USER_KEY);
  } else {
    await AsyncStorage.removeItem(USER_KEY);
  }
};
