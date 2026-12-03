/**
 * Serves dist the way Vercel does (cleanUrls, then vercel.json rewrites)
 * and fails on React hydration errors #418, #423 and #425.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const vercel = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));
const routes = [
  '/',
  '/login',
  '/register',
  '/map',
  '/favorites',
  '/appointments',
  '/account',
  '/account/legal',
  '/home',
  '/(tabs)',
  '/business/cleomed',
  '/business/subscription',
];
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

/** Filesystem first (cleanUrls), then rewrites. Same order as Vercel. */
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
      const label = `${viewport.width} ${route}`;
      if (/content="app-shell"/.test(html) && route !== '/(tabs)') {
        failures.push(`${label}: served app-shell instead of the route HTML`);
      }
      if (route === '/login' && !/type="(email|password)"|Zaloguj/i.test(html)) {
        failures.push(`${label}: server HTML has no login form`);
      }
      const titlePattern = route === '/' ? /Sessly/ : /\|\s*Sessly\s*$/;
      try {
        await page.waitForFunction((source) => new RegExp(source).test(document.title), titlePattern.source, { timeout: 5000 });
      } catch {
        failures.push(`${label}: title is "${await page.title()}"`);
      }
      const hydration = errors.filter((line) => /#(418|423|425)\b|hydrat/i.test(line));
      if (hydration.length) failures.push(`${label}: ${hydration[0].slice(0, 220)}`);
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
