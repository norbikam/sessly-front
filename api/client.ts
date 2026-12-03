import axios, { create as createAxios, AxiosError, InternalAxiosRequestConfig, isAxiosError } from 'axios';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { getApiLanguage } from '../i18n/languageStore';
import { getRefreshToken, getToken, removeToken, rotateSessionTokens } from '../utils/storage';
import { notifySessionExpired } from '../utils/session';
import {
  createRefreshGate,
  nextRefreshToken,
  readTokenPair,
  refreshFailureAction,
} from '../utils/sessionRefresh';

const DEV_PORT = '8000';

function normalizeApiUrl(value: string): string {
  const trimmed = value.replace(/\/+$/, '');
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
}

function getDevUrl(): string {
  const fullUrl = process.env.EXPO_PUBLIC_API_URL;
  if (fullUrl) return normalizeApiUrl(fullUrl);

  const fromEnv = process.env.EXPO_PUBLIC_API_HOST;
  if (fromEnv?.startsWith('http://') || fromEnv?.startsWith('https://')) {
    return normalizeApiUrl(fromEnv);
  }
  if (fromEnv) return `http://${fromEnv}:${DEV_PORT}/api`;

  const hostUri =
    Constants.expoConfig?.hostUri ||
    (Constants as { linkingUri?: string }).linkingUri;

  const host = hostUri
    ?.replace(/^[a-z]+:\/\//, "")
    .split(":")[0]
    .split("/")[0];

  if (host && host !== "localhost" && host !== "127.0.0.1") {
    return `http://${host}:${DEV_PORT}/api`;
  }

  if (Platform.OS === "android") {
    return `http://10.0.2.2:${DEV_PORT}/api`;
  }

  return `http://localhost:${DEV_PORT}/api`;
}

const productionApiUrl = process.env.EXPO_PUBLIC_API_URL;
if (!__DEV__ && !productionApiUrl) {
  throw new Error('EXPO_PUBLIC_API_URL must be configured for production builds.');
}

const BASE_URL = __DEV__
  ? getDevUrl()
  : normalizeApiUrl(productionApiUrl as string);

export const API_BASE_URL = BASE_URL;

type RetriableConfig = InternalAxiosRequestConfig & {
  _retry?: boolean;
};

const apiClient = createAxios({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

type RefreshResult = { access: string | null; loggedOut: boolean };

const refreshGate = createRefreshGate<RefreshResult>();

async function performRefresh(): Promise<RefreshResult> {
  const refreshToken = await getRefreshToken();
  if (!refreshToken) return { access: null, loggedOut: false };

  try {
    const response = await axios.post(`${BASE_URL}/users/token/refresh/`, {
      refresh: refreshToken,
    });
    const pair = readTokenPair(response.data);
    if (!pair) return { access: null, loggedOut: false };
    // Save the new refresh before anyone else can spend the blacklisted one.
    await rotateSessionTokens(
      refreshToken,
      pair.access,
      nextRefreshToken(refreshToken, pair.refresh),
    );
    return { access: pair.access, loggedOut: false };
  } catch (error) {
    const status = isAxiosError(error) ? error.response?.status : undefined;
    if (refreshFailureAction(status) === 'logout') {
      await removeToken();
      notifySessionExpired();
      return { access: null, loggedOut: true };
    }
    return { access: null, loggedOut: false };
  }
}

function refreshAccessToken(): Promise<RefreshResult> {
  return refreshGate(performRefresh);
}

apiClient.interceptors.request.use(
  async (config) => {
    try {
      const accessToken = await getToken();

      if (accessToken) {
        config.headers.Authorization = `Bearer ${accessToken}`;
      }

      config.headers['Accept-Language'] = getApiLanguage();

      // FormData must keep the browser/RN multipart boundary — never force JSON.
      // Uploads (logo/banner/avatar + WebP/S3) need more than the default 15s.
      if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
        const headers = config.headers as { delete?: (name: string) => void } & Record<string, unknown>;
        if (typeof headers.delete === 'function') {
          headers.delete('Content-Type');
        } else {
          delete headers['Content-Type'];
          delete headers['content-type'];
        }
        if (config.timeout == null || config.timeout <= 15000) {
          config.timeout = 120000;
        }
      }

      const method = (config.method || 'get').toLowerCase();
      if (['post', 'put', 'patch', 'delete'].includes(method) && config.url) {
        const [path, qs] = config.url.split('?');
        if (!path.endsWith('/')) {
          config.url = qs ? `${path}/?${qs}` : `${path}/`;
        }
      }
    } catch {
      // Never log the interceptor error: it can carry the Authorization header.
    }
    return config;
  },
  (err) => Promise.reject(err)
);

apiClient.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetriableConfig | undefined;
    const status = error.response?.status;
    const url = originalRequest?.url || '';

    if (
      status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !url.includes('/login/') &&
      !url.includes('/token/refresh/') &&
      !url.includes('/register/')
    ) {
      originalRequest._retry = true;

      const refreshed = await refreshAccessToken();
      if (refreshed.access) {
        originalRequest.headers = originalRequest.headers || {};
        originalRequest.headers.Authorization = `Bearer ${refreshed.access}`;
        return apiClient(originalRequest);
      }

      // 401/400 on refresh already cleared the session. A network miss keeps it.
      if (!refreshed.loggedOut) {
        const hadSession = Boolean(
          originalRequest.headers?.Authorization
          || originalRequest.headers?.authorization,
        );
        if (hadSession && !await getRefreshToken()) {
          await removeToken();
          notifySessionExpired();
        }
      }
    }

    return Promise.reject(error);
  }
);

/** Restore an access token from memory/session, or rotate the refresh token. */
export async function restoreSession(): Promise<string | null> {
  const existing = await getToken();
  if (existing) return existing;
  const refreshed = await refreshAccessToken();
  return refreshed.access;
}

export default apiClient;
export const api = apiClient;
