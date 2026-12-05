import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createNonce,
  interpretSocialResponse,
  socialButtonsAvailable,
} from './socialAuth';

const user = {
  id: '7',
  username: 'ada',
  email: 'ada@example.com',
  role: 'customer' as const,
  email_verified: true,
};

test('a missing web client id hides Google and Apple stays iOS-only', () => {
  assert.deepEqual(
    socialButtonsAvailable({ platform: 'web', expoGo: false, webClientId: '' }),
    { google: false, apple: false },
  );
  assert.deepEqual(
    socialButtonsAvailable({
      platform: 'web',
      expoGo: false,
      webClientId: 'web.apps.googleusercontent.com',
    }),
    { google: true, apple: false },
  );
  assert.deepEqual(
    socialButtonsAvailable({
      platform: 'ios',
      expoGo: false,
      iosClientId: 'ios.apps.googleusercontent.com',
      appleEnabled: true,
    }),
    { google: true, apple: true },
  );
  assert.deepEqual(
    socialButtonsAvailable({
      platform: 'android',
      expoGo: true,
      webClientId: 'web.apps.googleusercontent.com',
      appleEnabled: true,
    }),
    { google: false, apple: false },
  );
});

test('terms required is a step and a real login returns the same tokens as password login', () => {
  const terms = interpretSocialResponse(409, {
    status: 'terms_required',
    error_code: 'TERMS_REQUIRED',
    email: 'ada@example.com',
    first_name: 'Ada',
    last_name: 'Lovelace',
  });
  assert.equal(terms.status, 'terms_required');
  if (terms.status !== 'terms_required') return;
  assert.equal(terms.email, 'ada@example.com');

  const ok = interpretSocialResponse(200, {
    access: 'access-token',
    refresh: 'refresh-token',
    user,
  });
  assert.equal(ok.status, 'authenticated');
  if (ok.status !== 'authenticated') return;
  assert.equal(ok.access, 'access-token');
  assert.equal(ok.user.role, 'customer');
});

test('rejected tokens surface the Polish message and not the raw token', () => {
  assert.throws(
    () => interpretSocialResponse(401, {
      success: false,
      error: { code: 'INVALID_TOKEN', message: 'Nie udało się potwierdzić logowania. Spróbuj ponownie.' },
    }),
    (error: unknown) => {
      assert.ok(error instanceof Error);
      assert.match(error.message, /potwierdzić logowania/);
      assert.equal(error.message.includes('header.payload'), false);
      return true;
    },
  );
  assert.throws(
    () => interpretSocialResponse(403, {
      error: { code: 'ACCOUNT_DISABLED', message: 'To konto jest wyłączone. Napisz na support@sessly.pl.' },
    }),
    /wyłączone/,
  );
});

test('nonce is a hex string', () => {
  const nonce = createNonce();
  assert.match(nonce, /^[0-9a-f]{32}$/);
  assert.notEqual(nonce, createNonce());
});
