/**
 * Serves the prepared web export and fails when React error #418
 * (hydration mismatch) shows up, or when /login HTML has no form.
 *
 * Routes match the review: /login, /register, the app home (tabs),
 * /map and /business/cleomed, at 390 and 1440.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const routes = ['/', '/login', '/register', '/map', '/business/cleomed'];
const viewports = [
  { width: 390, height: 844 },
  { width: 1440, height: 900 },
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

function resolveFile(urlPath) {
  let relative = decodeURIComponent(urlPath);
  if (relative === '/' || relative === '') {
    const shell = path.join(dist, 'app-shell.html');
    return isFile(shell) ? shell : path.join(dist, 'index.html');
  }
  const businessProfile = relative.match(/^\/business\/([^/]+)$/);
  if (businessProfile) {
    const known = path.join(dist, `business/${businessProfile[1]}.html`);
    if (!isFile(known)) {
      const profile = path.join(dist, 'business/profile.html');
      if (isFile(profile)) return profile;
    }
  }
  const categoryProfile = relative.match(/^\/category\/([^/]+)$/);
  if (categoryProfile) {
    const known = path.join(dist, `category/${categoryProfile[1]}.html`);
    if (!isFile(known)) {
      const profile = path.join(dist, 'category/profile.html');
      if (isFile(profile)) return profile;
    }
  }
  if (relative.endsWith('/')) relative += 'index.html';
  const candidates = [
    path.join(dist, relative),
    path.join(dist, `${relative}.html`),
    path.join(dist, relative, 'index.html'),
  ];
  const file = candidates.find(isFile);
  if (file) return file;
  const shell = path.join(dist, 'app-shell.html');
  if (isFile(shell)) return shell;
  return path.join(dist, 'index.html');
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
  console.error('Missing dist/. Run npx expo export --platform web && node scripts/prepare-web-dist.mjs first.');
  process.exit(1);
}

const server = await startServer();
const { port } = server.address();
async function launchBrowser() {
  try {
    return await chromium.launch({ args: ['--disable-web-security'] });
  } catch {
    return await chromium.launch({ channel: 'chrome', args: ['--disable-web-security'] });
  }
}

const browser = await launchBrowser();
const failures = [];

try {
  for (const viewport of viewports) {
    for (const route of routes) {
      const page = await browser.newPage({ viewport });
      page.setDefaultNavigationTimeout(20000);
      await page.route('**/*', (route) => {
        const url = route.request().url();
        if (url.startsWith('http://127.0.0.1') || url.startsWith('data:') || url.startsWith('blob:')) {
          route.continue();
          return;
        }
        route.abort();
      });
      const errors = [];
      page.on('pageerror', (error) => errors.push(String(error)));
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
      });
      console.log('check', viewport.width, route);
      const response = await page.goto(`http://127.0.0.1:${port}${route}`, { waitUntil: 'domcontentloaded', timeout: 20000 });
      const html = await response?.text() || '';
      await page.waitForTimeout(800);
      const label = `${viewport.width} ${route}`;
      const hydration = errors.filter((line) => /418|hydrat/i.test(line));
      if (route === '/login' && !/type="(email|password)"|Zaloguj/i.test(html)) {
        failures.push(`${label}: server HTML has no login form`);
      }
      if (hydration.length) failures.push(`${label}: ${hydration[0].slice(0, 220)}`);
      const title = await page.title();
      if (!title.includes('Sessly')) failures.push(`${label}: title is "${title}"`);
      await page.close();
    }
  }
} finally {
  await browser.close();
  server.close();
}

if (failures.length) {
  console.error(failures.join('\n'));
  process.exit(1);
}
console.log('hydration check passed');
