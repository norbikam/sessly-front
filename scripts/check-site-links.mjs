/**
 * Navbar and footer links. Static documents (landing, Dla firm, legal pages)
 * must load as documents. App screens stay in the shell. Neither may 404.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(path.join(path.dirname(fileURLToPath(import.meta.url)), '../package.json'));
const { chromium } = require('playwright');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const vercel = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));

function contentType(file) {
  if (file.endsWith('.html')) return 'text/html; charset=utf-8';
  if (file.endsWith('.js')) return 'text/javascript; charset=utf-8';
  if (file.endsWith('.css')) return 'text/css; charset=utf-8';
  if (file.endsWith('.png')) return 'image/png';
  if (file.endsWith('.svg')) return 'image/svg+xml';
  if (file.endsWith('.woff2')) return 'font/woff2';
  if (file.endsWith('.webp')) return 'image/webp';
  return 'application/octet-stream';
}
function isFile(candidate) {
  return Boolean(candidate) && fs.existsSync(candidate) && fs.statSync(candidate).isFile();
}
function staticFile(pathname) {
  const relative = decodeURIComponent(pathname).replace(/^\/+/, '').replace(/\/+$/, '');
  if (!relative) return isFile(path.join(dist, 'index.html')) ? path.join(dist, 'index.html') : null;
  if (isFile(path.join(dist, relative))) return path.join(dist, relative);
  if (vercel.cleanUrls) {
    if (isFile(path.join(dist, `${relative}.html`))) return path.join(dist, `${relative}.html`);
    if (isFile(path.join(dist, relative, 'index.html'))) return path.join(dist, relative, 'index.html');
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
function resolveFile(urlPath) {
  const pathname = decodeURIComponent(urlPath.split('?')[0]) || '/';
  const direct = staticFile(pathname);
  if (direct) return direct;
  for (const rule of vercel.rewrites || []) {
    if (!sourceRegex(rule.source).test(pathname)) continue;
    return staticFile(rule.destination);
  }
  return null;
}

if (!fs.existsSync(path.join(dist, 'home.html')) || !fs.existsSync(path.join(dist, 'dla-firm.html'))) {
  console.error('Missing dist. Export the web build first.');
  process.exit(1);
}

const server = http.createServer((req, res) => {
  const file = resolveFile(new URL(req.url || '/', 'http://127.0.0.1').pathname);
  if (!isFile(file)) { res.writeHead(404); res.end('missing'); return; }
  res.writeHead(200, { 'content-type': contentType(file) });
  fs.createReadStream(file).pipe(res);
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ args: ['--disable-web-security'] }).catch(() => chromium.launch({ channel: 'chrome', args: ['--disable-web-security'] }));
const problems = [];

async function hrefs(page, rootSelector) {
  return page.$$eval(`${rootSelector} a[href]`, (nodes) => {
    const seen = new Set();
    const list = [];
    for (const node of nodes) {
      const href = node.getAttribute('href') || '';
      if (!href.startsWith('/') || seen.has(href)) continue;
      seen.add(href);
      list.push(href);
    }
    return list;
  });
}

async function clickEach(page, start, rootSelector, label) {
  await page.goto(`${origin}${start}`, { waitUntil: 'domcontentloaded', timeout: 20000 });
  await page.waitForSelector(`${rootSelector} a[href]`);
  const links = await hrefs(page, rootSelector);
  if (!links.length) problems.push(`${label}: no links in ${rootSelector}`);
  for (const href of links) {
    await page.goto(`${origin}${start}`, { waitUntil: 'domcontentloaded', timeout: 20000 });
    const link = page.locator(`${rootSelector} a[href="${href}"]`).first();
    const wanted = href.split('#')[0].replace(/\/+$/, '') || '/';
    await link.click();
    await page.waitForURL((url) => (url.pathname.replace(/\/+$/, '') || '/') === wanted, { timeout: 10000 });
    const text = await page.locator('body').innerText();
    if (text.includes('Nie ma takiej strony')) problems.push(`${label}: ${href} is the app 404`);
  }
}

try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await clickEach(page, '/home', '[data-testid="sessly-header"]', 'app navbar');
  await clickEach(page, '/home', '[data-testid="sessly-footer"]', 'app footer');
  await clickEach(page, '/', '[data-testid="sessly-header"]', 'landing navbar');
  await page.close();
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
console.log('site link check passed');
