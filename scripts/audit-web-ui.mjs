/**
 * Walk the public, client and salon screens and record layout problems.
 * Screenshots land in AUDIT_OUT (default /opt/cursor/artifacts/ui-audit).
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(path.join(path.dirname(fileURLToPath(import.meta.url)), '../package.json'));
const { chromium, webkit } = require('playwright');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const out = process.env.AUDIT_OUT || '/opt/cursor/artifacts/ui-audit';
fs.mkdirSync(out, { recursive: true });

const salon = {
  id: 'b1',
  name: 'CleoMed - Centrum Medycyny Estetycznej i Kosmetologii',
  slug: 'cleomed',
  category: 'beauty',
  category_label: 'Kosmetologia',
  city: 'Słupsk',
  address: 'ul. Wileńska 39',
  address_line1: 'ul. Wileńska 39',
  description: 'Zabiegi na twarz i ciało. Długi opis z polskimi znakami: ąćęłńóśźż.',
  timezone: 'Europe/Warsaw',
  latitude: 54.46,
  longitude: 17.03,
  services_count: 4,
  rating_avg: 4.8,
};
const service = { id: 's1', name: 'Usuwanie tatuażu i makijażu permanentnego', duration_minutes: 60, price_amount: '250', price_currency: 'PLN', is_active: true };
const appointment = {
  id: 'a1',
  business: 'cleomed',
  business_name: salon.name,
  service,
  status: 'confirmed',
  start: '2026-12-20T15:30:00',
  end: '2026-12-20T16:30:00',
};
const customer = { id: '1', username: 'norbert', first_name: 'Norbert', email: 'norbert@example.com', email_verified: true, role: 'customer' };
const owner = { id: '2', username: 'anna', first_name: 'Anna', last_name: 'Nowak', email: 'anna@example.com', email_verified: true, role: 'business_owner', businesses: [salon] };

const routes = [
  { path: '/', state: 'guest' },
  { path: '/dla-firm', state: 'guest' },
  { path: '/privacy', state: 'guest' },
  { path: '/terms', state: 'guest' },
  { path: '/cennik', state: 'guest' },
  { path: '/ranking', state: 'guest' },
  { path: '/usun-konto', state: 'guest' },
  { path: '/umowa-powierzenia', state: 'guest' },
  { path: '/login', state: 'guest' },
  { path: '/register', state: 'guest' },
  { path: '/forgot-password', state: 'guest' },
  { path: '/home', state: 'guest' },
  { path: '/map', state: 'guest' },
  { path: '/category/beauty', state: 'guest' },
  { path: '/business/cleomed', state: 'guest' },
  { path: '/home', state: 'client' },
  { path: '/map', state: 'client' },
  { path: '/favorites', state: 'client' },
  { path: '/appointments', state: 'client' },
  { path: '/account', state: 'client' },
  { path: '/account/preferences', state: 'client' },
  { path: '/account/notifications', state: 'client' },
  { path: '/account/edit-profile', state: 'client' },
  { path: '/account/change-password', state: 'client' },
  { path: '/account/privacy', state: 'client' },
  { path: '/account/support', state: 'client' },
  { path: '/account/following', state: 'client' },
  { path: '/account/legal', state: 'client' },
  { path: '/account/delete-account', state: 'client' },
  { path: '/notifications', state: 'client' },
  { path: '/business', state: 'owner' },
  { path: '/business/schedule', state: 'owner' },
  { path: '/business/manage-services', state: 'owner' },
  { path: '/business/staff', state: 'owner' },
  { path: '/business/subscription', state: 'owner' },
  { path: '/business/opening-hours', state: 'owner' },
  { path: '/business/locations', state: 'owner' },
  { path: '/business/gallery', state: 'owner' },
  { path: '/business/edit-profile', state: 'owner' },
  { path: '/business/categories', state: 'owner' },
  { path: '/business/service-form', state: 'owner' },
  { path: '/business/add-location', state: 'owner' },
];

const viewports = [
  { name: '390', width: 390, height: 844, engine: 'webkit', scale: 3 },
  { name: '360', width: 360, height: 800, engine: 'webkit', scale: 2 },
  { name: '1440', width: 1440, height: 900, engine: 'chromium', scale: 1 },
];

function fileFor(urlPath) {
  const rel = decodeURIComponent(urlPath.split('?')[0]).replace(/^\/+/, '').replace(/\/+$/, '');
  if (!rel) return path.join(dist, 'index.html');
  for (const candidate of [path.join(dist, rel), path.join(dist, `${rel}.html`), path.join(dist, rel, 'index.html')]) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
  }
  return null;
}

const server = http.createServer((req, res) => {
  const file = fileFor(new URL(req.url || '/', 'http://127.0.0.1').pathname);
  if (!file) { res.writeHead(404); res.end('missing'); return; }
  const type = file.endsWith('.js') ? 'text/javascript' : file.endsWith('.css') ? 'text/css' : file.endsWith('.css') ? 'text/css' : 'text/html';
  res.writeHead(200, { 'content-type': file.endsWith('.woff2') ? 'font/woff2' : type });
  fs.createReadStream(file).pipe(res);
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const people = { guest: null, client: customer, owner };

function bodyFor(url, person) {
  if (url.includes('/users/me')) return person || {};
  if (url.includes('/token/refresh')) return { access: 'access-test', refresh: 'refresh-test' };
  if (url.includes('/users/appointments')) return [appointment];
  if (url.includes('/users/favorites')) return [salon];
  if (url.includes('/notifications')) return [];
  if (/\/businesses\/[^/]+\/?$/.test(url)) return salon;
  if (url.includes('/businesses')) return { results: [salon] };
  if (url.includes('/services')) return [service];
  if (url.includes('/staff')) return [];
  if (url.includes('/locations')) return [{ id: 'l1', name: salon.name, city: 'Słupsk' }];
  return [];
}

const rows = [];
const browsers = {
  webkit: await webkit.launch(),
  chromium: await chromium.launch(),
};

for (const viewport of viewports) {
  for (const route of routes) {
    const person = people[route.state];
    const page = await browsers[viewport.engine].newPage({
      viewport: { width: viewport.width, height: viewport.height },
      deviceScaleFactor: viewport.scale,
      hasTouch: viewport.width < 500,
      isMobile: viewport.width < 500,
    });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message.slice(0, 180)));
    if (person) {
      await page.addInitScript((user) => {
        localStorage.setItem('user', JSON.stringify(user));
        localStorage.setItem('refresh_token', 'refresh-test');
        sessionStorage.setItem('access_token', 'access-test');
      }, person);
    }
    await page.route('**/*', (request) => {
      const url = request.request().url();
      if (url.startsWith(origin)) return request.continue();
      return request.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(bodyFor(url, person)),
      });
    });
    const shot = `${route.state}-${route.path.replace(/^\//, '').replace(/\//g, '_') || 'landing'}-${viewport.name}.png`;
    let notes = '';
    try {
      const response = await page.goto(origin + route.path, { waitUntil: 'domcontentloaded', timeout: 20000 });
      await page.waitForTimeout(700);
      const facts = await page.evaluate(() => {
        const header = document.querySelector('[data-testid="sessly-header"], .sessly-header');
        const headerBottom = header ? header.getBoundingClientRect().bottom : 0;
        const doc = document.documentElement;
        const overflow = doc.scrollWidth - doc.clientWidth;
        const inputs = [...document.querySelectorAll('input, textarea, select')].map((el) => {
          const style = getComputedStyle(el);
          const box = el.getBoundingClientRect();
          return { size: parseFloat(style.fontSize), w: Math.round(box.width), h: Math.round(box.height) };
        }).filter((el) => el.w > 0);
        const smallInputs = inputs.filter((el) => el.size < 16);
        const h1 = document.querySelector('h1');
        const h1Box = h1 ? h1.getBoundingClientRect() : null;
        const titleHidden = Boolean(h1Box && headerBottom > 8 && h1Box.top < headerBottom - 4 && h1Box.bottom > 0);
        return {
          overflow,
          smallInputs: smallInputs.length,
          titleHidden,
          text: (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 180),
        };
      });
      notes = [
        facts.overflow > 2 ? `horizontal overflow ${facts.overflow}px` : '',
        facts.smallInputs ? `${facts.smallInputs} inputs under 16px` : '',
        facts.titleHidden ? 'title under sticky header' : '',
        errors.length ? `error: ${errors[0]}` : '',
      ].filter(Boolean).join('; ');
      await page.screenshot({ path: path.join(out, shot), fullPage: false });
      rows.push({ ...route, viewport: viewport.name, status: notes ? 'issue' : 'ok', notes, shot });
    } catch (error) {
      rows.push({ ...route, viewport: viewport.name, status: 'fail', notes: error.message.slice(0, 180), shot: '' });
    }
    await page.close();
  }
}

await browsers.webkit.close();
await browsers.chromium.close();
server.close();

const lines = [
  '# Web UI audit',
  '',
  'Playwright WebKit at 390×844 (DPR 3) and 360×800, plus Chromium at 1440×900. Sessions are mocked. Production accounts were not used.',
  '',
  '| Route | State | Viewport | Status | Notes | Shot |',
  '| --- | --- | --- | --- | --- | --- |',
  ...rows.map((row) => `| \`${row.path}\` | ${row.state} | ${row.viewport} | ${row.status} | ${row.notes || ''} | ${row.shot} |`),
  '',
];
fs.writeFileSync(path.join(root, 'qa', 'ui-audit.md'), lines.join('\n'));
fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(rows, null, 2));
const issues = rows.filter((row) => row.status !== 'ok');
console.log(`pages ${rows.length}, issues ${issues.length}`);
for (const row of issues) console.log(`${row.status} ${row.viewport} ${row.state} ${row.path}: ${row.notes}`);
