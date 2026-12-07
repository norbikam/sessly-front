import { sanitizeInternalPath } from './safeUrl';
import { createNonce } from './socialAuth';

export type WebStore = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
};

export const GOOGLE_AUTH_ENDPOINT = 'https://accounts.google.com/o/oauth2/v2/auth';
export const GOOGLE_REDIRECT_STORAGE_KEY = 'sessly_google_redirect';
export const GOOGLE_ERROR_STORAGE_KEY = 'sessly_google_error';
export const GOOGLE_TERMS_STORAGE_KEY = 'sessly_google_terms';
export const GOOGLE_HASH_STORAGE_KEY = 'sessly_google_hash';

export const GOOGLE_CONTINUE_LABEL = 'Kontynuuj przy użyciu konta Google';
export const GOOGLE_CANCELLED_MESSAGE = 'Logowanie Google zostało przerwane.';
export const GOOGLE_RETRY_MESSAGE = 'Nie udało się potwierdzić logowania Google. Spróbuj ponownie.';
export const GOOGLE_TOKEN_MESSAGE = 'Nie udało się pobrać potwierdzenia Google.';

const MAX_NONCE = 128;
const MAX_TOKEN = 8192;

export type GoogleRedirectRequest = {
  state: string;
  nonce: string;
  remember: boolean;
  nextPath: string;
  returnPath: '/login' | '/register';
};

export type GoogleTermsResume = {
  idToken: string;
  nonce: string;
  email: string;
  firstName: string;
  lastName: string;
  remember: boolean;
  nextPath: string;
};

export type GoogleCallbackSuccess = {
  type: 'login';
  idToken: string;
  nonce: string;
  remember: boolean;
  nextPath: string;
  returnPath: '/login' | '/register';
};

export type GoogleCallbackFailure = {
  type: 'error';
  message: string;
};

export type GoogleCallbackAction = GoogleCallbackSuccess | GoogleCallbackFailure;

/**
 * GIS renderButton opens its sign-in UI with window.open from a cross-origin
 * iframe. iOS Safari and WebKit drop that popup and do not report an error.
 * Those browsers use a top-level OAuth redirect instead.
 */
export function prefersGoogleRedirect(input: {
  userAgent?: string | null;
  platform?: string | null;
  maxTouchPoints?: number | null;
}): boolean {
  const ua = input.userAgent || '';
  const platform = input.platform || '';
  const touch = input.maxTouchPoints || 0;
  const ios = /iPad|iPhone|iPod/.test(ua) || (platform === 'MacIntel' && touch > 1);
  if (ios) return true;
  const webKit = /AppleWebKit\//.test(ua);
  const safari = /Safari\//.test(ua);
  const chromiumFamily = /Chrome\/|Chromium\/|Edg\/|OPR\/|CriOS\/|FxiOS\/|Android/.test(ua);
  return webKit && safari && !chromiumFamily;
}

export function googleReturnPath(pathname: string | null | undefined): '/login' | '/register' {
  const path = (pathname || '').split('?')[0].split('#')[0].replace(/\/+$/, '');
  return path === '/register' ? '/register' : '/login';
}

export function googleRedirectUri(origin: string): string {
  const base = (origin || '').replace(/\/+$/, '');
  return `${base}/auth/google/callback`;
}

export function buildGoogleAuthUrl(input: {
  clientId: string;
  redirectUri: string;
  nonce: string;
  state: string;
}): string {
  const url = new URL(GOOGLE_AUTH_ENDPOINT);
  url.searchParams.set('client_id', input.clientId);
  url.searchParams.set('redirect_uri', input.redirectUri);
  url.searchParams.set('response_type', 'id_token');
  url.searchParams.set('response_mode', 'fragment');
  url.searchParams.set('scope', 'openid email profile');
  url.searchParams.set('nonce', input.nonce);
  url.searchParams.set('state', input.state);
  url.searchParams.set('prompt', 'select_account');
  return url.toString();
}

export function beginGoogleRedirect(input: {
  clientId: string;
  origin: string;
  remember: boolean;
  nextPath?: string | null;
  returnPath?: string | null;
  storage: WebStore;
  nonce?: string;
  state?: string;
}): string {
  const nonce = input.nonce || createNonce();
  const state = input.state || createNonce();
  const request: GoogleRedirectRequest = {
    state,
    nonce,
    remember: input.remember,
    nextPath: sanitizeInternalPath(input.nextPath || '') || '',
    returnPath: googleReturnPath(input.returnPath),
  };
  input.storage.setItem(GOOGLE_REDIRECT_STORAGE_KEY, JSON.stringify(request));
  input.storage.removeItem(GOOGLE_ERROR_STORAGE_KEY);
  input.storage.removeItem(GOOGLE_TERMS_STORAGE_KEY);
  input.storage.removeItem(GOOGLE_HASH_STORAGE_KEY);
  return buildGoogleAuthUrl({
    clientId: input.clientId,
    redirectUri: googleRedirectUri(input.origin),
    nonce,
    state,
  });
}

export function takeGoogleRedirectRequest(storage: WebStore): GoogleRedirectRequest | null {
  const raw = storage.getItem(GOOGLE_REDIRECT_STORAGE_KEY);
  storage.removeItem(GOOGLE_REDIRECT_STORAGE_KEY);
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as Partial<GoogleRedirectRequest>;
    if (typeof data.state !== 'string' || typeof data.nonce !== 'string') return null;
    if (!data.state || !data.nonce || data.state.length > MAX_NONCE || data.nonce.length > MAX_NONCE) {
      return null;
    }
    return {
      state: data.state,
      nonce: data.nonce,
      remember: data.remember !== false,
      nextPath: sanitizeInternalPath(data.nextPath) || '',
      returnPath: data.returnPath === '/register' ? '/register' : '/login',
    };
  } catch {
    return null;
  }
}

export function parseGoogleCallbackHash(hash: string): { idToken: string; state: string; error: string } {
  const body = hash.startsWith('#') ? hash.slice(1) : hash;
  const params = new URLSearchParams(body);
  return {
    idToken: params.get('id_token') || '',
    state: params.get('state') || '',
    error: params.get('error') || '',
  };
}

export function captureGoogleCallbackHash(
  current: { hash: string; pathname: string; search: string },
  storage: WebStore,
): { hash: string; scrub: boolean; url: string } {
  const hash = current.hash || '';
  const url = `${current.pathname}${current.search}`;
  if (hash.length > 1) {
    storage.setItem(GOOGLE_HASH_STORAGE_KEY, hash);
    return { hash, scrub: true, url };
  }
  return { hash: storage.getItem(GOOGLE_HASH_STORAGE_KEY) || '', scrub: false, url };
}

export function clearGoogleCallbackHash(storage: WebStore): void {
  storage.removeItem(GOOGLE_HASH_STORAGE_KEY);
}

export function resolveGoogleCallback(hash: string, request: GoogleRedirectRequest | null): GoogleCallbackAction {
  const parsed = parseGoogleCallbackHash(hash);
  const stateOk = Boolean(
    request
    && parsed.state
    && parsed.state.length <= MAX_NONCE
    && parsed.state === request.state,
  );
  if (!stateOk || !request) {
    return { type: 'error', message: GOOGLE_RETRY_MESSAGE };
  }
  if (parsed.error) {
    return {
      type: 'error',
      message: parsed.error === 'access_denied' ? GOOGLE_CANCELLED_MESSAGE : GOOGLE_RETRY_MESSAGE,
    };
  }
  if (!parsed.idToken || parsed.idToken.length > MAX_TOKEN || parsed.idToken.split('.').length !== 3) {
    return { type: 'error', message: GOOGLE_TOKEN_MESSAGE };
  }
  return {
    type: 'login',
    idToken: parsed.idToken,
    nonce: request.nonce,
    remember: request.remember,
    nextPath: request.nextPath,
    returnPath: request.returnPath,
  };
}

export function saveGoogleAuthError(storage: WebStore, message: string): void {
  const text = message.trim().slice(0, 300);
  if (!text) return;
  storage.setItem(GOOGLE_ERROR_STORAGE_KEY, text);
}

export function consumeGoogleAuthError(storage: WebStore): string {
  const message = storage.getItem(GOOGLE_ERROR_STORAGE_KEY) || '';
  storage.removeItem(GOOGLE_ERROR_STORAGE_KEY);
  return message.trim().slice(0, 300);
}

export function saveGoogleTermsResume(storage: WebStore, resume: GoogleTermsResume): void {
  if (!resume.idToken || resume.idToken.length > MAX_TOKEN) return;
  storage.setItem(GOOGLE_TERMS_STORAGE_KEY, JSON.stringify({
    idToken: resume.idToken,
    nonce: resume.nonce,
    email: resume.email,
    firstName: resume.firstName,
    lastName: resume.lastName,
    remember: resume.remember,
    nextPath: sanitizeInternalPath(resume.nextPath) || '',
  }));
}

export function consumeGoogleTermsResume(storage: WebStore): GoogleTermsResume | null {
  const raw = storage.getItem(GOOGLE_TERMS_STORAGE_KEY);
  storage.removeItem(GOOGLE_TERMS_STORAGE_KEY);
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as Partial<GoogleTermsResume>;
    if (typeof data.idToken !== 'string' || !data.idToken || data.idToken.length > MAX_TOKEN) return null;
    return {
      idToken: data.idToken,
      nonce: typeof data.nonce === 'string' ? data.nonce : '',
      email: typeof data.email === 'string' ? data.email : '',
      firstName: typeof data.firstName === 'string' ? data.firstName : '',
      lastName: typeof data.lastName === 'string' ? data.lastName : '',
      remember: data.remember !== false,
      nextPath: sanitizeInternalPath(data.nextPath) || '',
    };
  } catch {
    return null;
  }
}
