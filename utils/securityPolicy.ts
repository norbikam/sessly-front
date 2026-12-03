/**
 * Pure security rules for the Sessly client.
 * No React Native imports — safe to unit-test in Node.
 *
 * Web sessions cannot use HttpOnly cookies without a backend change:
 * the API returns JWTs in JSON and the app sends Authorization: Bearer.
 * Access tokens stay in memory and sessionStorage (tab lifetime).
 * A refresh token is written to localStorage only when the user opts into
 * remember-me. XSS can still read that refresh token; the mitigation that
 * does not require an API change is a strict Content-Security-Policy.
 */

export type WebStore = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
};

export const ACCESS_TOKEN_KEY = 'access_token';
export const REFRESH_TOKEN_KEY = 'refresh_token';

const CHECKOUT_HOST_SUFFIXES = [
  'checkout.stripe.com',
  'billing.stripe.com',
  'stripe.com',
  'payu.com',
  'secure.payu.com',
  'merch-prod.snd.payu.com',
];

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** JSON embedded in a <script> block. Breaks out of </script> and HTML. */
export function scriptJson(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export function isAllowedCheckoutUrl(url: string | null | undefined): boolean {
  return hostAllowed(url, CHECKOUT_HOST_SUFFIXES);
}

/** Salon websites: https only, no userinfo, no javascript:/data:. */
export function isAllowedWebsiteUrl(url: string | null | undefined): boolean {
  const parsed = httpsUrl(url);
  if (!parsed) return false;
  if (parsed.username || parsed.password) return false;
  return Boolean(parsed.hostname);
}

export function normalizeWebsiteUrl(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return '';
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`;
  return isAllowedWebsiteUrl(withScheme) ? withScheme : null;
}

/** tel: with a phone number only — no extra headers or schemes. */
export function safeTelUrl(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const compact = phone.trim().replace(/[^\d+]/g, '');
  if (!/^\+?[0-9]{6,15}$/.test(compact)) return null;
  return `tel:${compact}`;
}

export function safeMapsUrl(query: string | null | undefined): string | null {
  const value = (query || '').trim();
  if (!value) return null;
  return `https://maps.apple.com/?q=${encodeURIComponent(value.slice(0, 300))}`;
}

/**
 * Post-login return path. Same-origin path only.
 * Rejects protocol-relative, backslash, scheme, and dot-dot URLs.
 */
export function sanitizeInternalPath(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.startsWith('/\\')) return null;
  let path = trimmed;
  try {
    path = decodeURIComponent(trimmed);
  } catch {
    return null;
  }
  if (!path.startsWith('/') || path.startsWith('//')) return null;
  if (path.includes('\\') || path.includes('://') || path.includes('..')) return null;
  if (/[\u0000-\u001f\s]/.test(path)) return null;
  return path;
}

const OWNER_BUSINESS_SEGMENTS = new Set([
  'edit-profile',
  'manage-services',
  'service-form',
  'categories',
  'opening-hours',
  'gallery',
  'schedule',
  'staff',
  'staff-hours',
  'staff-stats',
  'staff-home',
  'locations',
  'add-location',
  'subscription',
  'onboarding',
  'medical-credentials',
]);

export function isOwnerBusinessPath(pathname: string): boolean {
  const parts = pathname.split('?')[0].split('#')[0].split('/').filter(Boolean);
  if (parts[0] !== 'business') return false;
  if (parts.length === 1) return true;
  return OWNER_BUSINESS_SEGMENTS.has(parts[1]);
}

/** Screens that show account or business data and must redirect when logged out. */
export function requiresSession(pathname: string): boolean {
  const path = pathname.split('?')[0].split('#')[0];
  if (path === '/account' || path.startsWith('/account/')) return true;
  if (path === '/notifications' || path.startsWith('/notifications/')) return true;
  if (path === '/appointment' || path.startsWith('/appointment/')) return true;
  return isOwnerBusinessPath(path);
}

export function writeWebToken(
  stores: { session: WebStore; local: WebStore },
  key: string,
  value: string,
  rememberMe: boolean,
): void {
  const persistentRefresh = key === REFRESH_TOKEN_KEY && rememberMe;
  if (persistentRefresh) {
    stores.local.setItem(key, value);
    stores.session.removeItem(key);
    return;
  }
  stores.session.setItem(key, value);
  stores.local.removeItem(key);
}

export function readWebToken(
  stores: { session: WebStore; local: WebStore },
  key: string,
): string | null {
  if (key === ACCESS_TOKEN_KEY) {
    const legacy = stores.local.getItem(key);
    if (legacy) {
      if (!stores.session.getItem(key)) stores.session.setItem(key, legacy);
      stores.local.removeItem(key);
    }
    return stores.session.getItem(key);
  }
  return stores.session.getItem(key) || stores.local.getItem(key);
}

export function stripWebAccountSecrets<T extends { accessToken?: string; refreshToken?: string }>(
  accounts: T[],
): T[] {
  return accounts.map((account) => ({
    ...account,
    accessToken: '',
    refreshToken: '',
  }));
}

export type StorePackageRef = {
  productIdentifier: string;
};

/** Buy only the product id the API returned. Never a fallback package. */
export function selectStorePackage<T extends StorePackageRef>(
  packages: T[],
  productId: string | null | undefined,
): T | null {
  const id = (productId || '').trim();
  if (!id) return null;
  return packages.find((item) => item.productIdentifier === id) || null;
}

export type PurchaseDecision = {
  ok: boolean;
  pending: boolean;
  message: string;
};

/**
 * The client does not grant access. `ok` is true only after the API
 * reports access_allowed (set by the RevenueCat webhook, not by this app).
 */
export function accessDecision(backendAllows: boolean): PurchaseDecision {
  if (backendAllows) {
    return {
      ok: true,
      pending: false,
      message: 'Serwer potwierdził dostęp do lokalizacji.',
    };
  }
  return {
    ok: false,
    pending: true,
    message: 'Płatność przyjęta. Dostęp włączy się, gdy serwer potwierdzi paragon ze sklepu.',
  };
}

export function subscriptionPriceLabel(
  amount: string | number | null | undefined,
  currency: string | null | undefined,
): string | null {
  if (amount == null || amount === '') return null;
  const numeric = typeof amount === 'number' ? amount : Number(String(amount).replace(',', '.'));
  if (!Number.isFinite(numeric)) return null;
  const code = (currency || '').trim();
  if (!code) return null;
  return `${amount} ${code} / mc`;
}

const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const BEARER = /Bearer\s+[A-Za-z0-9._~+/-]+=*/gi;
const JWT = /eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/g;

/** Strip tokens, emails and JWTs before a log line or a Sentry message. */
export function redact(value: string): string {
  return value
    .replace(BEARER, 'Bearer [redacted]')
    .replace(JWT, '[jwt]')
    .replace(EMAIL, '[email]');
}

export function redactError(error: unknown): string {
  if (error instanceof Error) return redact(error.message).slice(0, 300);
  if (typeof error === 'string') return redact(error).slice(0, 300);
  return 'request failed';
}

function httpsUrl(url: string | null | undefined): URL | null {
  if (!url || typeof url !== 'string') return null;
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol !== 'https:') return null;
    return parsed;
  } catch {
    return null;
  }
}

function hostAllowed(url: string | null | undefined, suffixes: string[]): boolean {
  const parsed = httpsUrl(url);
  if (!parsed) return false;
  const host = parsed.hostname.toLowerCase();
  return suffixes.some((allowed) => host === allowed || host.endsWith(`.${allowed}`));
}
