/**
 * Location permission on the static web export.
 * A short Geolocation timeout fails while Chrome's prompt is still open, so a
 * fix that arrives after Allow never reaches the list. A saved refusal must
 * also be ignored once the browser is asking again.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(path.join(path.dirname(fileURLToPath(import.meta.url)), '../package.json'));
const { chromium } = require('playwright');
const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist');

const slupsk = {
  id: '1', name: 'CleoMed', slug: 'cleomed', category: 'beauty', category_label: 'Uroda',
  city: 'Słupsk', address_line1: 'Wileńska 39', latitude: 54.468, longitude: 17.02,
  description: 'Salon', services_count: 2, is_active: true, images: [],
};
const gdansk = {
  id: '2', name: 'Fala', slug: 'fala', category: 'spa', category_label: 'SPA',
  city: 'Gdańsk', address_line1: 'Długa 1', latitude: 54.35, longitude: 18.65,
  description: 'Spa', services_count: 1, is_active: true, images: [],
};
const list = { count: 2, next: null, previous: null, results: [gdansk, slupsk] };

function contentType(file) {
  if (file.endsWith('.js')) return 'text/javascript';
  if (file.endsWith('.css')) return 'text/css';
  if (file.endsWith('.html')) return 'text/html';
  if (file.endsWith('.svg')) return 'image/svg+xml';
  if (file.endsWith('.png')) return 'image/png';
  if (file.endsWith('.webp')) return 'image/webp';
  if (file.endsWith('.woff2')) return 'font/woff2';
  return 'application/octet-stream';
}

function fileFor(urlPath) {
  const clean = decodeURIComponent(urlPath.split('?')[0]);
  const rel = clean === '/' ? 'index.html' : clean.replace(/^\//, '');
  for (const candidate of [path.join(dist, rel), path.join(dist, `${rel}.html`), path.join(dist, rel, 'index.html')]) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
  }
  return null;
}

if (!fs.existsSync(path.join(dist, 'home.html'))) {
  console.error('Missing dist/home.html. Export the web build first.');
  process.exit(1);
}

const server = http.createServer((req, res) => {
  const file = fileFor(new URL(req.url || '/', 'http://127.0.0.1').pathname);
  if (!file) { res.writeHead(404); res.end('missing'); return; }
  res.writeHead(200, { 'content-type': contentType(file) });
  fs.createReadStream(file).pipe(res);
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ args: ['--disable-web-security'] }).catch(() => chromium.launch({ channel: 'chrome', args: ['--disable-web-security'] }));
const problems = [];

function mockApi(page) {
  return page.route('**/*', (route) => {
    const url = route.request().url();
    if (url.startsWith(origin)) return route.continue();
    const json = (body) => route.fulfill({ status: 200, contentType: 'application/json', body });
    if (url.includes('/categories')) return json(JSON.stringify([{ value: 'beauty', label: 'Uroda', slug: 'beauty' }]));
    if (url.includes('/businesses')) return json(JSON.stringify(list));
    return json('[]');
  });
}

/** Prompt stays open longer than the old 8s timeout. A short timeout fails immediately. */
async function installPrompt(page) {
  await page.addInitScript(() => {
    const status = {
      state: 'prompt',
      _onchange: null,
      _listeners: new Set(),
      addEventListener(type, fn) { if (type === 'change') this._listeners.add(fn); },
      removeEventListener(type, fn) { this._listeners.delete(fn); },
      set onchange(fn) { this._onchange = fn; },
      get onchange() { return this._onchange; },
    };
    const query = async (desc) => {
      if (desc && desc.name !== 'geolocation') throw new TypeError(String(desc && desc.name));
      return status;
    };
    try {
      if (!navigator.permissions) {
        Object.defineProperty(navigator, 'permissions', { configurable: true, value: { query } });
      } else {
        navigator.permissions.query = query;
      }
    } catch {
      Object.defineProperty(navigator, 'permissions', { configurable: true, value: { query } });
    }
    window.__geoCalls = 0;
    window.__geoOptions = null;
    const geo = navigator.geolocation;
    if (!geo) return;
    geo.getCurrentPosition = (success, error, options) => {
      window.__geoCalls += 1;
      window.__geoOptions = {
        timeout: options && options.timeout,
        maximumAge: options && options.maximumAge,
      };
      const timeout = options && typeof options.timeout === 'number' ? options.timeout : 0;
      if (timeout < 15000) {
        if (error) error({ code: 3, message: 'timeout' });
        return;
      }
      window.setTimeout(() => {
        success({
          coords: { latitude: 54.468, longitude: 17.02, accuracy: 20 },
          timestamp: Date.now(),
        });
      }, 600);
    };
  });
}

try {
  const homeContext = await browser.newContext({ viewport: { width: 390, height: 900 } });
  const home = await homeContext.newPage();
  await installPrompt(home);
  await mockApi(home);
  await home.goto(`${origin}/home`, { waitUntil: 'domcontentloaded' });
  await home.evaluate(() => { window.__doc = 1; });
  await home.getByText('Użyj mojej lokalizacji', { exact: true }).waitFor({ timeout: 8000 });
  const earlyCalls = await home.evaluate(() => window.__geoCalls || 0);
  if (earlyCalls !== 0) problems.push(`/home asked for a position before the button (${earlyCalls})`);
  await home.getByText('Użyj mojej lokalizacji', { exact: true }).click();
  await home.getByText('Szukam lokalizacji…').waitFor({ timeout: 4000 });
  await home.getByText('W pobliżu: Słupsk').waitFor({ timeout: 8000 });
  const options = await home.evaluate(() => window.__geoOptions);
  if (!options || options.timeout < 120000) problems.push(`/home timeout does not cover the permission prompt: ${JSON.stringify(options)}`);
  if (!options || options.maximumAge < 600000) problems.push(`/home maximumAge is too short: ${JSON.stringify(options)}`);
  const marker = await home.evaluate(() => window.__doc);
  if (marker !== 1) problems.push('/home reloaded before showing the distance');
  const text = await home.locator('body').innerText();
  if (!text.includes('1 m')) problems.push('/home did not show the distance without a reload');
  if (text.indexOf('CleoMed') > text.indexOf('Fala')) problems.push('/home did not put the nearer salon first');
  await homeContext.close();

  const mapContext = await browser.newContext({ viewport: { width: 390, height: 900 } });
  const map = await mapContext.newPage();
  await installPrompt(map);
  await mockApi(map);
  await map.goto(`${origin}/map`, { waitUntil: 'domcontentloaded' });
  await map.evaluate(() => { window.__doc = 1; });
  await map.getByText('Użyj mojej lokalizacji', { exact: true }).click();
  await map.getByText('1 m').waitFor({ timeout: 8000 });
  const mapOptions = await map.evaluate(() => window.__geoOptions);
  if (!mapOptions || mapOptions.timeout < 120000) problems.push(`/map timeout does not cover the permission prompt: ${JSON.stringify(mapOptions)}`);
  if ((await map.evaluate(() => window.__doc)) !== 1) problems.push('/map reloaded before showing the distance');
  await mapContext.close();

  const landingContext = await browser.newContext({ viewport: { width: 390, height: 900 } });
  const landing = await landingContext.newPage();
  await installPrompt(landing);
  await mockApi(landing);
  await landing.goto(`${origin}/`, { waitUntil: 'domcontentloaded' });
  await landing.evaluate(() => { window.__doc = 1; });
  await landing.locator('#near').click();
  await landing.waitForFunction(() => (document.getElementById('search-note')?.textContent || '').includes('najbliższych'));
  const landingOptions = await landing.evaluate(() => window.__geoOptions);
  if (!landingOptions || landingOptions.timeout < 120000) problems.push(`landing timeout does not cover the permission prompt: ${JSON.stringify(landingOptions)}`);
  if ((await landing.evaluate(() => window.__doc)) !== 1) problems.push('landing reloaded before sorting by distance');
  const results = await landing.locator('#wyniki').innerText();
  if (!results.includes('m')) problems.push('landing did not show a distance');
  if (results.indexOf('CleoMed') > results.indexOf('Fala')) problems.push('landing did not put the nearer salon first');
  await landingContext.close();

  const deniedContext = await browser.newContext({ viewport: { width: 390, height: 900 } });
  const denied = await deniedContext.newPage();
  await denied.addInitScript(() => {
    localStorage.setItem('sessly_user_place', JSON.stringify({ status: 'denied' }));
    const status = {
      state: 'prompt',
      _onchange: null,
      _listeners: new Set(),
      addEventListener(type, fn) { if (type === 'change') this._listeners.add(fn); },
      removeEventListener(type, fn) { this._listeners.delete(fn); },
      set onchange(fn) { this._onchange = fn; },
      get onchange() { return this._onchange; },
    };
    window.__setGeoPermission = (state) => {
      status.state = state;
      if (status._onchange) status._onchange();
      for (const fn of status._listeners) fn();
    };
    window.__geoCalls = 0;
    const query = async (desc) => {
      if (desc && desc.name !== 'geolocation') throw new TypeError(String(desc && desc.name));
      return status;
    };
    try {
      if (!navigator.permissions) {
        Object.defineProperty(navigator, 'permissions', { configurable: true, value: { query } });
      } else {
        navigator.permissions.query = query;
      }
    } catch {
      Object.defineProperty(navigator, 'permissions', { configurable: true, value: { query } });
    }
    const geo = navigator.geolocation;
    if (geo) {
      geo.getCurrentPosition = () => { window.__geoCalls += 1; };
    }
  });
  await mockApi(denied);
  await denied.goto(`${origin}/home`, { waitUntil: 'domcontentloaded' });
  await denied.getByText('Użyj mojej lokalizacji', { exact: true }).waitFor({ timeout: 8000 });
  await denied.waitForTimeout(500);
  if (await denied.getByText('Lokalizacja wyłączona').count()) {
    problems.push('saved denial is shown while the browser permission is prompt');
  }
  const stored = await denied.evaluate(() => localStorage.getItem('sessly_user_place'));
  if (stored && stored.includes('"denied"')) problems.push(`saved denial was kept: ${stored}`);
  if ((await denied.evaluate(() => window.__geoCalls || 0)) !== 0) {
    problems.push('prompt permission asked for a position on load');
  }
  await denied.evaluate(() => window.__setGeoPermission('denied'));
  await denied.getByText('Lokalizacja wyłączona — spróbuj ponownie').waitFor({ timeout: 4000 });
  await denied.evaluate(() => window.__setGeoPermission('prompt'));
  await denied.getByText('Użyj mojej lokalizacji', { exact: true }).waitFor({ timeout: 4000 });
  if (await denied.getByText('Lokalizacja wyłączona').count()) {
    problems.push('denial stayed after the permission changed back to prompt');
  }
  await deniedContext.close();
} catch (error) {
  problems.push(error instanceof Error ? error.stack || error.message : String(error));
} finally {
  await browser.close();
  server.close();
}

if (problems.length) {
  console.error(problems.join('\n\n'));
  process.exit(1);
}
console.log('user location permission checks passed');
