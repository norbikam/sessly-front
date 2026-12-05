/**
 * The navbar must already be styled before JavaScript runs.
 * Chrome used to inject chrome.css from a client effect, so the first paint
 * was an unstyled row in the top-left corner.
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
const out = process.env.FOUC_SHOTS || '/opt/cursor/artifacts/fouc';
const vercel = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));
fs.mkdirSync(out, { recursive: true });

const routes = ['/', '/home', '/map', '/business/cleomed', '/login'];
const widths = [1440, 390];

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
    const destination = rule.destination.replace(/^\//, '');
    return staticFile(`/${destination}`);
  }
  return null;
}

if (!fs.existsSync(path.join(dist, 'home.html'))) {
  console.error('Missing dist/home.html. Export the web build first.');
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

function shotName(route, width, when) {
  const slug = route === '/' ? 'landing' : route.replace(/^\//, '').replace(/\//g, '-');
  return path.join(out, `${when}-${slug}-${width}.png`);
}

async function headerState(page) {
  return page.evaluate(() => {
    const inner = document.querySelector('[data-testid="sessly-header-inner"]');
    const header = document.querySelector('[data-testid="sessly-header"], .sessly-header');
    const nav = document.querySelector('[data-testid="sessly-nav-wide"]');
    const burger = document.querySelector('[data-testid="sessly-nav-toggle"]');
    const link = document.querySelector('[data-testid="sessly-nav-wide"] a');
    const chrome = !!document.getElementById('sessly-chrome')
      || !!document.querySelector('link[href="/marketplace/chrome.css"], link[href$="/marketplace/chrome.css"]');
    const shell = !!document.getElementById('sessly-web-shell-css') || document.documentElement.dataset.sessly === 'marketplace';
    if (!inner || !header) return { missing: true, chrome, shell };
    const box = link ? link.getBoundingClientRect() : { x: 0 };
    return {
      missing: false,
      display: getComputedStyle(inner).display,
      background: getComputedStyle(header).backgroundColor,
      nav: nav ? getComputedStyle(nav).display : '',
      burger: burger ? getComputedStyle(burger).display : '',
      linkX: Math.round(box.x),
      chrome,
      shell,
    };
  });
}

function assertStyled(label, state, width) {
  if (state.missing) {
    problems.push(`${label}: navbar missing`);
    return;
  }
  if (!state.chrome && !state.shell) problems.push(`${label}: chrome stylesheet is not in the document`);
  if (state.display !== 'flex') problems.push(`${label}: navbar is ${state.display}, not flex`);
  const bg = state.background || '';
  if (!bg.includes('255, 255, 255') && bg !== 'rgb(255, 255, 255)') {
    problems.push(`${label}: navbar background is ${bg}`);
  }
  if (width >= 861) {
    if (state.linkX < 200) problems.push(`${label}: first nav link is at x=${state.linkX}, still in the corner`);
    if (state.nav === 'none') problems.push(`${label}: desktop nav is hidden`);
  } else if (state.burger === 'none' || state.nav !== 'none') {
    problems.push(`${label}: mobile chrome is nav=${state.nav} burger=${state.burger}`);
  }
}

async function slow(page) {
  const client = await page.context().newCDPSession(page);
  await client.send('Network.enable');
  await client.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 200,
    downloadThroughput: 800 * 1024,
    uploadThroughput: 200 * 1024,
  });
  await client.send('Emulation.setCPUThrottlingRate', { rate: 4 });
}

try {
  for (const width of widths) {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    const blocked = await context.newPage();
    await blocked.route('**/*.js', (route) => route.abort());
    for (const route of routes) {
      const label = `no-js ${width} ${route}`;
      await blocked.goto(`${origin}${route}`, { waitUntil: 'domcontentloaded', timeout: 20000 });
      const state = await headerState(blocked);
      assertStyled(label, state, width);
      if (route === '/home' && width >= 861) {
        const menu = await blocked.locator('[data-testid="sessly-nav-wide"]').innerText();
        if (!menu.includes('Zaloguj się') || !menu.includes('Załóż konto')) {
          problems.push(`${label}: logged-out auth links are missing before JavaScript`);
        }
      }
      if (route === '/map') {
        const map = await blocked.evaluate(() => {
          const frame = document.querySelector('[data-testid="sessly-map-frame"]');
          const caption = [...document.querySelectorAll('div')].find((el) => (el.textContent || '').trim() === 'Dane mapy © OpenStreetMap');
          const footer = document.querySelector('[data-testid="sessly-footer"]');
          if (!frame || !caption || !footer) return { missing: true };
          const frameBox = frame.getBoundingClientRect();
          const captionBox = caption.getBoundingClientRect();
          const footerBox = footer.getBoundingClientRect();
          return {
            missing: false,
            frameH: Math.round(frameBox.height),
            captionBottom: Math.round(captionBox.bottom),
            footerTop: Math.round(footerBox.top),
          };
        });
        if (map.missing) problems.push(`${label}: map frame or caption missing`);
        else if (map.frameH < 420) problems.push(`${label}: map frame is ${map.frameH}px before JavaScript`);
        else if (map.captionBottom > map.footerTop + 1) problems.push(`${label}: map caption overlaps the footer`);
      }
      await blocked.screenshot({ path: shotName(route, width, 'early') });
    }
    await context.close();

    const live = await browser.newContext({ viewport: { width, height: 900 } });
    const page = await live.newPage();
    await slow(page);
    for (const route of routes) {
      const label = `slow ${width} ${route}`;
      await page.goto(`${origin}${route}`, { waitUntil: 'domcontentloaded', timeout: 30000 });
      assertStyled(`${label} dcl`, await headerState(page), width);
      await page.screenshot({ path: shotName(route, width, 'dcl') });
      await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
      assertStyled(`${label} reload`, await headerState(page), width);
      await page.waitForLoadState('load', { timeout: 30000 }).catch(() => undefined);
      await page.screenshot({ path: shotName(route, width, 'loaded') });
    }
    if (width === 1440) {
      await page.goto(`${origin}/home`, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.waitForSelector('[data-testid="sessly-nav-wide"] a');
      await page.evaluate(() => { window.__shell = document.querySelector('[data-testid="sessly-shell"]'); });
      await page.locator('[data-testid="sessly-nav-wide"] a', { hasText: 'Mapa' }).click();
      await page.waitForURL('**/map', { timeout: 15000 });
      const same = await page.evaluate(() => window.__shell && window.__shell === document.querySelector('[data-testid="sessly-shell"]'));
      if (!same) problems.push('in-app navigation remounted the shell');
      assertStyled('nav home to map', await headerState(page), width);
      await page.screenshot({ path: shotName('/map', width, 'navigated') });
    }
    await live.close();
  }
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
console.log('fouc check passed');
