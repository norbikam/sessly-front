/**
 * Logged-in refresh and deep link: the URL must stay, and the phone tab bar
 * must not come back. Session is seeded before the first paint.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const vercel = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));

const customer = {
  id: '1',
  username: 'norbert',
  first_name: 'Norbert',
  email: 'norbert@example.com',
  email_verified: true,
  role: 'customer',
};

const owner = { ...customer, role: 'business_owner', username: 'studio' };

const salon = {
  id: '9',
  name: 'CleoMed',
  slug: 'cleomed',
  category: 'beauty',
  category_label: 'Uroda i kosmetyka',
  city: 'Słupsk',
  address_line1: 'Wileńska 39/99',
  postal_code: '76-200',
  country: 'PL',
  timezone: 'Europe/Warsaw',
  description: 'Twoje piękno w dobrych rękach',
  services: [],
  images: [],
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
};

const routes = [
  { path: '/home', user: customer },
  { path: '/favorites', user: customer },
  { path: '/appointments', user: customer },
  { path: '/map', user: customer },
  { path: '/account', user: customer },
  { path: '/account/notifications', user: customer },
  { path: '/login', user: customer },
  { path: '/register', user: null },
  { path: '/business/cleomed', user: customer },
  { path: '/category/beauty', user: null },
  { path: '/business/subscription', user: owner },
];

function contentType(file) {
  if (file.endsWith('.html')) return 'text/html; charset=utf-8';
  if (file.endsWith('.js')) return 'text/javascript; charset=utf-8';
  if (file.endsWith('.css')) return 'text/css; charset=utf-8';
  if (file.endsWith('.json')) return 'application/json';
  if (file.endsWith('.png')) return 'image/png';
  if (file.endsWith('.woff2')) return 'font/woff2';
  if (file.endsWith('.svg')) return 'image/svg+xml';
  return 'application/octet-stream';
}

function isFile(candidate) {
  return fs.existsSync(candidate) && fs.statSync(candidate).isFile();
}

function staticFile(pathname) {
  const relative = decodeURIComponent(pathname).replace(/^\/+/, '').replace(/\/+$/, '');
  if (!relative) {
    const index = path.join(dist, 'index.html');
    return isFile(index) ? index : null;
  }
  const exact = path.join(dist, relative);
  if (isFile(exact)) return exact;
  if (vercel.cleanUrls) {
    const html = path.join(dist, `${relative}.html`);
    if (isFile(html)) return html;
    const nested = path.join(dist, relative, 'index.html');
    if (isFile(nested)) return nested;
  }
  return null;
}

function sourceRegex(source) {
  const pattern = source.replace(/\/:([A-Za-z0-9_]+)(\((?:\\.|[^()]|\([^)]*\))*\))?/g, (_, _name, group) => {
    const body = group ? group.slice(1, -1) : '[^/]+';
    return `/(${body})`;
  });
  return new RegExp(`^${pattern}$`);
}

function rewriteFile(pathname) {
  for (const rule of vercel.rewrites || []) {
    if (!sourceRegex(rule.source).test(pathname)) continue;
    const destination = rule.destination.replace(/^\//, '');
    const exact = path.join(dist, destination);
    if (isFile(exact)) return exact;
    if (vercel.cleanUrls) {
      const html = path.join(dist, `${destination}.html`);
      if (isFile(html)) return html;
    }
  }
  return null;
}

function resolveFile(urlPath) {
  const pathname = decodeURIComponent(urlPath.split('?')[0]) || '/';
  return staticFile(pathname) || rewriteFile(pathname);
}

function startServer() {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    const file = resolveFile(url.pathname);
    if (!isFile(file)) {
      res.writeHead(404);
      res.end('missing');
      return;
    }
    res.writeHead(200, { 'content-type': contentType(file) });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

if (!fs.existsSync(path.join(dist, 'index.html'))) {
  console.error('Missing dist/. Run the web export first.');
  process.exit(1);
}

const server = await startServer();
const { port } = server.address();
const browser = await chromium.launch({ args: ['--disable-web-security'] }).catch(() => chromium.launch({
  channel: 'chrome',
  args: ['--disable-web-security'],
}));
const failures = [];

try {
  const rootPage = await browser.newPage();
  await rootPage.addInitScript((user) => {
    localStorage.setItem('user', JSON.stringify(user));
    localStorage.setItem('refresh_token', 'refresh-test');
    sessionStorage.setItem('access_token', 'access-test');
  }, customer);
  await rootPage.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'domcontentloaded' });
  await rootPage.waitForURL('**/home', { timeout: 8000 }).catch(() => {});
  const landed = new URL(rootPage.url()).pathname.replace(/\/+$/, '') || '/';
  if (landed !== '/home') failures.push(`logged-in / went to ${landed}, expected /home`);
  await rootPage.close();

  for (const route of routes) {
    const page = await browser.newPage();
    if (route.user) {
      await page.addInitScript((user) => {
        localStorage.setItem('user', JSON.stringify(user));
        localStorage.setItem('refresh_token', 'refresh-test');
        sessionStorage.setItem('access_token', 'access-test');
      }, route.user);
    }
    await page.route('**/*', (request) => {
      const url = request.request().url();
      if (url.startsWith(`http://127.0.0.1:${port}`)) {
        request.continue();
        return;
      }
      if (url.includes('/users/me')) {
        request.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(route.user || customer),
        });
        return;
      }
      if (url.includes('/token/refresh')) {
        request.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ access: 'access-test', refresh: 'refresh-test' }),
        });
        return;
      }
      if (/\/businesses\/[^/]+\/?$/.test(url)) {
        request.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(salon),
        });
        return;
      }
      request.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
    });
    const response = await page.goto(`http://127.0.0.1:${port}${route.path}`, { waitUntil: 'domcontentloaded', timeout: 20000 });
    if (!response || response.status() >= 400) failures.push(`${route.path}: HTTP ${response?.status()}`);
    await page.waitForTimeout(400);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(700);
    const next = new URL(page.url()).pathname.replace(/\/+$/, '') || '/';
    if (next !== route.path) failures.push(`${route.path}: refresh landed on ${next}`);
    const tabs = await page.locator('[role="tablist"]').count();
    if (tabs) failures.push(`${route.path}: bottom tab bar is present`);
    const shell = await page.getByTestId('sessly-shell').count();
    if (!shell) failures.push(`${route.path}: missing website navigation`);
    await page.close();
  }
} finally {
  await browser.close();
  server.close();
}

if (failures.length) {
  console.error(failures.join('\n'));
  process.exit(1);
}
console.log('refresh check passed');
