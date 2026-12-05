/**
 * Web Google button: it renders when EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID is set,
 * and a mocked API walks the terms step, a client redirect, and a salon redirect.
 *
 * Starts its own Expo web server. Does not call Google or the real API.
 */
import { spawn } from 'node:child_process';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const port = Number(process.env.GOOGLE_AUTH_PORT || 8091);
const origin = `http://127.0.0.1:${port}`;
const clientId = 'test-client.apps.googleusercontent.com';

const customer = {
  id: '7',
  username: 'ada',
  email: 'ada@example.com',
  first_name: 'Ada',
  last_name: 'Lovelace',
  role: 'customer',
  email_verified: true,
};
const owner = { ...customer, id: '8', username: 'salon', role: 'business_owner' };

const gisStub = `
  window.google = window.google || {};
  window.google.accounts = window.google.accounts || {};
  window.google.accounts.id = {
    initialize(config) { window.__gis = config; },
    renderButton(parent) {
      parent.replaceChildren();
      const button = document.createElement('button');
      button.type = 'button';
      button.id = 'gis-continue';
      button.textContent = 'Kontynuuj z Google';
      button.onclick = () => {
        if (window.__gis && window.__gis.callback) {
          window.__gis.callback({ credential: 'header.payload.sig' });
        }
      };
      parent.appendChild(button);
    },
  };
`;

function waitForServer(url, timeoutMs) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const tick = () => {
      const request = http.get(url, (response) => {
        response.resume();
        if ((response.statusCode || 500) < 500) resolve();
        else retry();
      });
      request.on('error', retry);
    };
    const retry = () => {
      if (Date.now() - started > timeoutMs) reject(new Error(`Expo web did not answer ${url}`));
      else setTimeout(tick, 1000);
    };
    tick();
  });
}

function installRoutes(page, state) {
  return page.route('**/*', async (route) => {
    const url = route.request().url();
    if (url.includes('accounts.google.com/gsi/client')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/javascript',
        body: gisStub,
      });
      return;
    }
    if (url.includes('/api/users/google')) {
      const body = state.google.shift() || state.google[0];
      if (!body) {
        await route.fulfill({ status: 500, contentType: 'application/json', body: '{}' });
        return;
      }
      await route.fulfill({
        status: body.status,
        contentType: 'application/json',
        body: JSON.stringify(body.data),
      });
      return;
    }
    if (url.includes('/api/')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ count: 0, next: null, previous: null, results: [] }),
      });
      return;
    }
    await route.continue();
  });
}

async function openLogin(page, state) {
  await installRoutes(page, state);
  const base = globalThis.__sesslyOrigin || origin;
  await page.goto(`${base}/login`, { waitUntil: 'domcontentloaded' });
  await page.getByText('Zaloguj się', { exact: true }).first().waitFor({ timeout: 120000 });
  await page.locator('#gis-continue').waitFor({ timeout: 20000 });
}

const child = spawn(
  'npx',
  ['expo', 'start', '--web', '--host', 'localhost', '--port', String(port)],
  {
    cwd: root,
    detached: true,
    env: {
      ...process.env,
      CI: '1',
      BROWSER: 'none',
      EXPO_NO_TELEMETRY: '1',
      EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID: clientId,
      EXPO_PUBLIC_API_URL: 'https://api.sessly.pl',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  },
);
let logs = '';
child.stdout.on('data', (chunk) => { logs += chunk.toString(); });
child.stderr.on('data', (chunk) => { logs += chunk.toString(); });

const browser = await chromium.launch({ headless: true });
try {
  const loggedOrigin = await new Promise((resolve, reject) => {
    const started = Date.now();
    const tick = () => {
      const match = logs.match(/https?:\/\/(?:localhost|127\.0\.0\.1):\d+/);
      if (match) resolve(match[0].replace('localhost', '127.0.0.1'));
      else if (Date.now() - started > 180000) reject(new Error('Expo did not print a URL'));
      else setTimeout(tick, 500);
    };
    tick();
  });
  const base = loggedOrigin || origin;
  await waitForServer(base, 30000);
  globalThis.__sesslyOrigin = base;
  const page = await browser.newPage();

  const terms = {
    status: 409,
    data: {
      status: 'terms_required',
      error_code: 'TERMS_REQUIRED',
      detail: 'Zaakceptuj regulamin i politykę prywatności, aby utworzyć konto.',
      email: 'ada@example.com',
      first_name: 'Ada',
      last_name: 'Lovelace',
    },
  };
  const session = (user) => ({
    status: 200,
    data: { access: 'access-token', refresh: 'refresh-token', user },
  });

  await openLogin(page, { google: [terms, session(customer)] });
  const button = page.locator('#gis-continue');
  if ((await button.innerText()) !== 'Kontynuuj z Google') {
    throw new Error('Google button label is not the official Polish continue label');
  }
  await button.click();
  await page.getByTestId('social-terms').waitFor();
  await page.getByText('ada@example.com').waitFor();
  await page.getByTestId('social-terms-checkbox').click();
  await page.getByTestId('social-terms-submit').click();
  await page.waitForURL(/\/home(?:\?|$)/, { timeout: 20000 });

  const denied = await browser.newPage();
  await openLogin(denied, {
    google: [{
      status: 401,
      data: {
        success: false,
        error: { code: 'INVALID_TOKEN', message: 'Nie udało się potwierdzić logowania. Spróbuj ponownie.' },
      },
    }],
  });
  await denied.locator('#gis-continue').click();
  await denied.getByText('Nie udało się potwierdzić logowania').waitFor();

  const salon = await browser.newPage();
  await openLogin(salon, { google: [session(owner)] });
  await salon.locator('#gis-continue').click();
  await salon.waitForURL(/\/business(?:\?|$)/, { timeout: 20000 });

  const register = await browser.newPage();
  await installRoutes(register, { google: [] });
  await register.goto(`${globalThis.__sesslyOrigin || origin}/register`, { waitUntil: 'domcontentloaded' });
  await register.locator('#gis-continue').waitFor({ timeout: 20000 });
  await register.getByText('Dla Biznesu').click();
  await register.locator('#gis-continue').waitFor({ state: 'detached' });
  await register.getByTestId('social-business-note').waitFor();

  console.log('google auth web flow ok');
} catch (error) {
  console.error(logs.slice(-4000));
  console.error(error);
  process.exitCode = 1;
} finally {
  if (child.pid) {
    try { process.kill(-child.pid, 'SIGKILL'); } catch { child.kill('SIGKILL'); }
  }
  await Promise.race([
    browser.close().catch(() => undefined),
    new Promise((resolve) => setTimeout(resolve, 4000)),
  ]);
  process.exit(process.exitCode || 0);
}
