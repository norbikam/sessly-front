import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

import {
  accessDecision,
  escapeHtml,
  isAllowedCheckoutUrl,
  isAllowedWebsiteUrl,
  normalizeWebsiteUrl,
  readWebToken,
  redact,
  requiresSession,
  safeMapsUrl,
  safeTelUrl,
  sanitizeInternalPath,
  scriptJson,
  selectStorePackage,
  stripWebAccountSecrets,
  subscriptionPriceLabel,
  writeWebToken,
} from './securityPolicy';

function memoryStore(initial: Record<string, string> = {}) {
  const data = { ...initial };
  return {
    data,
    getItem(key: string) {
      return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null;
    },
    setItem(key: string, value: string) {
      data[key] = value;
    },
    removeItem(key: string) {
      delete data[key];
    },
  };
}

test('checkout and website URLs reject javascript and non-https', () => {
  assert.equal(isAllowedCheckoutUrl('javascript:alert(1)'), false);
  assert.equal(isAllowedCheckoutUrl('https://evil.com'), false);
  assert.equal(isAllowedCheckoutUrl('https://checkout.stripe.com/c/pay_123'), true);
  assert.equal(isAllowedCheckoutUrl('https://billing.stripe.com/p/session'), true);
  assert.equal(isAllowedWebsiteUrl('javascript:alert(document.cookie)'), false);
  assert.equal(isAllowedWebsiteUrl('http://salon.example'), false);
  assert.equal(isAllowedWebsiteUrl('https://user:pass@salon.example'), false);
  assert.equal(isAllowedWebsiteUrl('https://salon.example/cennik'), true);
  assert.equal(normalizeWebsiteUrl('salon.example'), 'https://salon.example');
  assert.equal(normalizeWebsiteUrl('javascript:alert(1)'), null);
  assert.equal(normalizeWebsiteUrl(''), '');
});

test('tel and maps links cannot carry another scheme', () => {
  assert.equal(safeTelUrl('+48 600 100 200'), 'tel:+48600100200');
  assert.equal(safeTelUrl('javascript:alert(1)'), null);
  assert.equal(safeTelUrl('123'), null);
  assert.equal(safeMapsUrl('Warszawa, Marszałkowska'), 'https://maps.apple.com/?q=Warszawa%2C%20Marsza%C5%82kowska');
  assert.equal(safeMapsUrl(''), null);
});

test('login return path is an internal path', () => {
  assert.equal(sanitizeInternalPath('/account/edit-profile'), '/account/edit-profile');
  assert.equal(sanitizeInternalPath('/business/schedule?filter=today'), '/business/schedule?filter=today');
  assert.equal(sanitizeInternalPath('https://evil.example'), null);
  assert.equal(sanitizeInternalPath('//evil.example'), null);
  assert.equal(sanitizeInternalPath('/\\evil.example'), null);
  assert.equal(sanitizeInternalPath('/%2F%2Fevil.example'), null);
  assert.equal(sanitizeInternalPath('/account/../../evil'), null);
  assert.equal(sanitizeInternalPath('javascript:alert(1)'), null);
  assert.equal(requiresSession('/business/subscription'), true);
  assert.equal(requiresSession('/business/medical-credentials'), true);
  assert.equal(requiresSession('/business/cleomed'), false);
  assert.equal(requiresSession('/account/delete-account'), true);
  assert.equal(requiresSession('/usun-konto'), false);
  assert.equal(requiresSession('/appointment/abc'), true);
});

test('map payload cannot break out of a script tag and tooltips are text', () => {
  const payload = scriptJson({
    title: '</script><script>alert(1)</script>',
  });
  assert.equal(payload.includes('<'), false);
  assert.equal(escapeHtml('<img src=x onerror=alert(1)>'), '&lt;img src=x onerror=alert(1)&gt;');
});

test('web access token never stays in localStorage; saved accounts drop tokens', () => {
  const session = memoryStore();
  const local = memoryStore();
  writeWebToken({ session, local }, 'access_token', 'access-1', true);
  writeWebToken({ session, local }, 'refresh_token', 'refresh-1', true);
  assert.equal(session.data.access_token, 'access-1');
  assert.equal(local.data.access_token, undefined);
  assert.equal(local.data.refresh_token, 'refresh-1');

  const legacy = memoryStore();
  const oldLocal = memoryStore({ access_token: 'legacy-access' });
  assert.equal(readWebToken({ session: legacy, local: oldLocal }, 'access_token'), 'legacy-access');
  assert.equal(oldLocal.data.access_token, undefined);
  assert.equal(legacy.data.access_token, 'legacy-access');

  const stripped = stripWebAccountSecrets([
    { id: '1', accessToken: 'a', refreshToken: 'r' },
  ]);
  assert.deepEqual(stripped, [{ id: '1', accessToken: '', refreshToken: '' }]);
});

test('store purchase follows the API product and the API access flag', () => {
  const chosen = selectStorePackage(
    [
      { productIdentifier: 'sessly.location.monthly', sku: 'right' },
      { productIdentifier: 'other', sku: 'wrong' },
    ],
    'sessly.location.monthly',
  );
  assert.equal(chosen?.sku, 'right');
  assert.equal(selectStorePackage([{ productIdentifier: 'other', sku: 'wrong' }], 'sessly.location.monthly'), null);
  assert.equal(accessDecision(false).ok, false);
  assert.equal(accessDecision(false).pending, true);
  assert.equal(accessDecision(true).ok, true);
  assert.equal(subscriptionPriceLabel(null, 'PLN'), null);
  assert.equal(subscriptionPriceLabel('125.00', 'PLN'), '125.00 PLN / mc');
});

test('redaction removes bearer tokens, JWTs and emails', () => {
  const raw = 'Bearer abc.def.ghi user@sessly.pl eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.signature';
  const cleaned = redact(raw);
  assert.equal(cleaned.includes('abc.def'), false);
  assert.equal(cleaned.includes('user@sessly.pl'), false);
  assert.equal(cleaned.includes('eyJhbGci'), false);
});

test('vercel.json sends the production security headers', () => {
  const vercel = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), 'vercel.json'), 'utf8'),
  ) as { headers?: { source: string; headers: { key: string; value: string }[] }[] };
  const headers = Object.fromEntries(
    (vercel.headers || []).flatMap((rule) => rule.headers.map((item) => [item.key, item.value])),
  );
  assert.match(headers['Strict-Transport-Security'] || '', /max-age=\d+/);
  assert.equal(headers['X-Content-Type-Options'], 'nosniff');
  assert.match(headers['Referrer-Policy'] || '', /strict-origin-when-cross-origin/);
  assert.match(headers['Content-Security-Policy'] || '', /frame-ancestors 'none'/);
  assert.match(headers['Content-Security-Policy'] || '', /js\.stripe\.com/);
  assert.match(headers['Content-Security-Policy'] || '', /tile\.openstreetmap\.org/);
  assert.match(headers['Content-Security-Policy'] || '', /api\.sessly\.pl/);
  const csp = headers['Content-Security-Policy'] || '';
  assert.match(csp, /accounts\.google\.com/);
  for (const directive of ['script-src', 'style-src', 'connect-src', 'frame-src']) {
    const part = csp.match(new RegExp(`${directive}[^;]*`));
    assert.ok(part, directive);
    assert.match(part[0], /https:\/\/accounts\.google\.com/);
  }
  assert.notEqual(headers['Cross-Origin-Opener-Policy'], 'same-origin');
  assert.match(headers['Permissions-Policy'] || '', /camera=\(\)/);
  assert.equal(headers['X-Frame-Options'], 'DENY');
  assert.doesNotMatch(headers['Content-Security-Policy'] || '', /unsafe-eval/);
});
