import type { User } from '../types/api';

export type SocialProvider = 'google' | 'apple';

export type SocialLoginBody = {
  id_token: string;
  nonce?: string;
  accept_terms?: boolean;
  terms_version?: string;
  consent_platform?: string;
  consent_app_version?: string;
  first_name?: string;
  last_name?: string;
};

export type SocialSuccess = {
  status: 'authenticated';
  access: string;
  refresh: string;
  user: User;
};

export type SocialTermsRequired = {
  status: 'terms_required';
  email: string;
  first_name: string;
  last_name: string;
};

const FALLBACK: Record<string, string> = {
  INVALID_TOKEN: 'Nie udało się potwierdzić logowania. Spróbuj ponownie.',
  SOCIAL_EMAIL_UNVERIFIED: 'Dostawca nie potwierdził adresu e-mail tego konta.',
  ACCOUNT_DISABLED: 'To konto jest wyłączone. Napisz na support@sessly.pl.',
  SOCIAL_AUTH_DISABLED: 'To logowanie nie jest jeszcze włączone.',
  SOCIAL_ACCOUNT_CONFLICT: 'To konto jest już połączone z innym logowaniem.',
};

export function createNonce(): string {
  const bytes = new Uint8Array(16);
  const cryptoObj = globalThis.crypto;
  if (!cryptoObj?.getRandomValues) {
    throw new Error('Brak generatora losowego.');
  }
  cryptoObj.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export function socialButtonsAvailable(input: {
  platform: 'web' | 'ios' | 'android';
  expoGo: boolean;
  webClientId?: string;
  iosClientId?: string;
  appleEnabled?: boolean;
}): { google: boolean; apple: boolean } {
  if (input.platform === 'web') {
    return { google: Boolean(input.webClientId), apple: false };
  }
  if (input.expoGo) return { google: false, apple: false };
  if (input.platform === 'ios') {
    return {
      google: Boolean(input.iosClientId),
      apple: Boolean(input.appleEnabled),
    };
  }
  return { google: Boolean(input.webClientId), apple: false };
}

/**
 * Turn the API body into a result. 409 with TERMS_REQUIRED is a step, not a failure.
 * Anything else without tokens throws an Error whose message is safe to show.
 */
export function interpretSocialResponse(status: number, data: unknown): SocialSuccess | SocialTermsRequired {
  const record = data && typeof data === 'object' ? data as Record<string, unknown> : {};
  const nested = record.error && typeof record.error === 'object'
    ? record.error as Record<string, unknown>
    : null;
  const code = typeof nested?.code === 'string'
    ? nested.code
    : typeof record.error_code === 'string'
      ? record.error_code
      : '';
  const topStatus = typeof record.status === 'string' ? record.status : '';
  if (status === 409 || topStatus === 'terms_required' || code === 'TERMS_REQUIRED') {
    return {
      status: 'terms_required',
      email: typeof record.email === 'string' ? record.email : '',
      first_name: typeof record.first_name === 'string' ? record.first_name : '',
      last_name: typeof record.last_name === 'string' ? record.last_name : '',
    };
  }
  const user = record.user;
  if (
    status >= 200
    && status < 300
    && typeof record.access === 'string'
    && typeof record.refresh === 'string'
    && user
    && typeof user === 'object'
  ) {
    return {
      status: 'authenticated',
      access: record.access,
      refresh: record.refresh,
      user: user as User,
    };
  }
  const serverMessage = typeof nested?.message === 'string'
    ? nested.message
    : typeof record.detail === 'string'
      ? record.detail
      : '';
  const message = serverMessage || FALLBACK[code] || 'Nie udało się zalogować. Spróbuj ponownie.';
  const error = new Error(message);
  (error as Error & { code?: string }).code = code;
  throw error;
}

export function socialErrorMessage(error: unknown, provider: SocialProvider): string {
  const fallback = provider === 'apple'
    ? 'Nie udało się zalogować przez Apple.'
    : 'Nie udało się zalogować przez Google.';
  if (error instanceof Error && error.message && !/^network error$/i.test(error.message)) {
    return error.message;
  }
  return fallback;
}
