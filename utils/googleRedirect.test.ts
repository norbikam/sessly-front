import assert from 'node:assert/strict';
import test from 'node:test';
import {
  GOOGLE_CANCELLED_MESSAGE,
  GOOGLE_ERROR_STORAGE_KEY,
  GOOGLE_RETRY_MESSAGE,
  GOOGLE_TERMS_STORAGE_KEY,
  beginGoogleRedirect,
  buildGoogleAuthUrl,
  consumeGoogleAuthError,
  consumeGoogleTermsResume,
  googleRedirectUri,
  googleReturnPath,
  prefersGoogleRedirect,
  resolveGoogleCallback,
  saveGoogleAuthError,
  saveGoogleTermsResume,
  takeGoogleRedirectRequest,
  type WebStore,
} from './googleRedirect';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
const CRIOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1';
const SAFARI = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15';
const CHROME = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';

function memory(): WebStore & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (key) => (data.has(key) ? data.get(key) || '' : null),
    setItem: (key, value) => { data.set(key, value); },
    removeItem: (key) => { data.delete(key); },
  };
}

test('iOS and WebKit use the redirect flow and Chromium keeps the popup', () => {
  assert.equal(prefersGoogleRedirect({ userAgent: IPHONE }), true);
  assert.equal(prefersGoogleRedirect({ userAgent: CRIOS }), true);
  assert.equal(prefersGoogleRedirect({ userAgent: SAFARI }), true);
  assert.equal(prefersGoogleRedirect({
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15',
    platform: 'MacIntel',
    maxTouchPoints: 5,
  }), true);
  assert.equal(prefersGoogleRedirect({ userAgent: CHROME }), false);
  assert.equal(prefersGoogleRedirect({ userAgent: ANDROID }), false);
  assert.equal(prefersGoogleRedirect({ userAgent: '' }), false);
});

test('the redirect URI is the current origin plus the callback path', () => {
  assert.equal(googleRedirectUri('https://sessly.pl'), 'https://sessly.pl/auth/google/callback');
  assert.equal(googleRedirectUri('https://www.sessly.pl/'), 'https://www.sessly.pl/auth/google/callback');
  assert.equal(
    googleRedirectUri('https://sessly-front-git-update-norbikams-projects.vercel.app'),
    'https://sessly-front-git-update-norbikams-projects.vercel.app/auth/google/callback',
  );
  assert.equal(googleRedirectUri('http://localhost:8081'), 'http://localhost:8081/auth/google/callback');
  assert.equal(googleReturnPath('/register'), '/register');
  assert.equal(googleReturnPath('/login?next=/home'), '/login');
  assert.equal(googleReturnPath('/account'), '/login');
});

test('the authorize URL carries id_token, nonce, state and the fragment response', () => {
  const storage = memory();
  const url = new URL(beginGoogleRedirect({
    clientId: 'client.apps.googleusercontent.com',
    origin: 'https://sessly.pl',
    remember: false,
    nextPath: '/appointments',
    returnPath: '/register',
    storage,
    nonce: 'nonce-1',
    state: 'state-1',
  }));
  assert.equal(url.origin + url.pathname, 'https://accounts.google.com/o/oauth2/v2/auth');
  assert.equal(url.searchParams.get('response_type'), 'id_token');
  assert.equal(url.searchParams.get('response_mode'), 'fragment');
  assert.equal(url.searchParams.get('scope'), 'openid email profile');
  assert.equal(url.searchParams.get('nonce'), 'nonce-1');
  assert.equal(url.searchParams.get('state'), 'state-1');
  assert.equal(url.searchParams.get('redirect_uri'), 'https://sessly.pl/auth/google/callback');
  assert.equal(url.searchParams.get('client_id'), 'client.apps.googleusercontent.com');
  const saved = takeGoogleRedirectRequest(storage);
  assert.equal(saved?.remember, false);
  assert.equal(saved?.nextPath, '/appointments');
  assert.equal(saved?.returnPath, '/register');
  assert.equal(takeGoogleRedirectRequest(storage), null);
  assert.equal(storage.data.has(GOOGLE_ERROR_STORAGE_KEY), false);
});

test('a bad callback state is a Polish error and does not echo the token', () => {
  const request = {
    state: 'state-1',
    nonce: 'nonce-1',
    remember: true,
    nextPath: '',
    returnPath: '/login' as const,
  };
  const mismatch = resolveGoogleCallback('#id_token=header.payload.sig&state=other', request);
  assert.equal(mismatch.type, 'error');
  if (mismatch.type !== 'error') return;
  assert.equal(mismatch.message, GOOGLE_RETRY_MESSAGE);
  assert.equal(mismatch.message.includes('header.payload'), false);

  const missing = resolveGoogleCallback('', null);
  assert.equal(missing.type, 'error');

  const cancelled = resolveGoogleCallback('#error=access_denied&state=state-1', request);
  assert.equal(cancelled.type, 'error');
  if (cancelled.type !== 'error') return;
  assert.equal(cancelled.message, GOOGLE_CANCELLED_MESSAGE);

  const ok = resolveGoogleCallback('#id_token=aaa.bbb.ccc&state=state-1&token_type=Bearer', request);
  assert.equal(ok.type, 'login');
  if (ok.type !== 'login') return;
  assert.equal(ok.idToken, 'aaa.bbb.ccc');
  assert.equal(ok.nonce, 'nonce-1');
});

test('login errors and the terms handoff are one-time', () => {
  const storage = memory();
  saveGoogleAuthError(storage, 'Nie udało się potwierdzić logowania. Spróbuj ponownie.');
  assert.match(consumeGoogleAuthError(storage), /potwierdzić logowania/);
  assert.equal(consumeGoogleAuthError(storage), '');

  saveGoogleTermsResume(storage, {
    idToken: 'aaa.bbb.ccc',
    nonce: 'nonce-1',
    email: 'ada@example.com',
    firstName: 'Ada',
    lastName: 'Lovelace',
    remember: true,
    nextPath: 'https://evil.example',
  });
  const resume = consumeGoogleTermsResume(storage);
  assert.equal(resume?.email, 'ada@example.com');
  assert.equal(resume?.nextPath, '');
  assert.equal(storage.data.has(GOOGLE_TERMS_STORAGE_KEY), false);
  assert.equal(consumeGoogleTermsResume(storage), null);
});

test('buildGoogleAuthUrl does not put the token in the query', () => {
  const url = buildGoogleAuthUrl({
    clientId: 'client',
    redirectUri: 'https://sessly.pl/auth/google/callback',
    nonce: 'n',
    state: 's',
  });
  assert.equal(url.includes('id_token='), false);
});
