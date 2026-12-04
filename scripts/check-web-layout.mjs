/**
 * Production web export: the document scrolls, the nav shares one baseline,
 * and nothing overflows sideways. Runs against dist the way Vercel serves it.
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
  id: '1', username: 'norbert', first_name: 'Norbert', email: 'norbert@example.com',
  email_verified: true, role: 'customer',
};
const owner = { ...customer, role: 'business_owner' };
const salon = {
  id: '9', name: 'CleoMed', slug: 'cleomed', category: 'beauty',
  category_label: 'Uroda i kosmetyka', city: 'Słupsk', address_line1: 'Wileńska 39/99',
  description: 'Twoje piękno w dobrych rękach', services_count: 32,
  services: [{ id: 's1', name: 'Zabieg', duration_minutes: 60, price_amount: '100', is_active: true, options: [] }],
  images: [], timezone: 'Europe/Warsaw', country: 'PL', postal_code: '76-200',
  created_at: '2024-01-01T00:00:00Z', updated_at: '2024-01-01T00:00:00Z',
};
const list = { count: 1, next: null, previous: null, results: [salon] };

const widths = [1440, 1280, 1024, 768, 390];
const cases = [
  { path: '/', user: null, landing: true },
  { path: '/home', user: customer },
  { path: '/home', user: null },
  { path: '/favorites', user: customer },
  { path: '/appointments', user: customer },
  { path: '/map', user: customer },
  { path: '/account', user: customer },
  { path: '/login', user: null },
  { path: '/register', user: null },
  { path: '/business/cleomed', user: customer },
  { path: '/category/beauty', user: null },
  { path: '/business/subscription', user: owner },
];

function isFile(candidate) {
  return fs.existsSync(candidate) && fs.statSync(candidate).isFile();
}
function staticFile(pathname) {
  const relative = decodeURIComponent(pathname).replace(/^\/+/, '').replace(/\/+$/, '');
  if (!relative) return path.join(dist, 'index.html');
  for (const candidate of [path.join(dist, relative), path.join(dist, `${relative}.html`), path.join(dist, relative, 'index.html')]) {
    if (isFile(candidate)) return candidate;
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
  const file = staticFile(pathname);
  if (file) return file;
  for (const rule of vercel.rewrites || []) {
    if (!sourceRegex(rule.source).test(pathname)) continue;
    const html = path.join(dist, `${rule.destination.replace(/^\//, '')}.html`);
    if (isFile(html)) return html;
  }
  return null;
}
function contentType(file) {
  if (file.endsWith('.js')) return 'text/javascript';
  if (file.endsWith('.css')) return 'text/css';
  if (file.endsWith('.html')) return 'text/html';
  if (file.endsWith('.woff2')) return 'font/woff2';
  if (file.endsWith('.png')) return 'image/png';
  return 'application/octet-stream';
}

if (!isFile(path.join(dist, 'index.html'))) {
  console.error('Missing dist/. Export the web build first.');
  process.exit(1);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url || '/', 'http://127.0.0.1');
  const file = resolveFile(url.pathname);
  if (!file) { res.writeHead(404); res.end('missing'); return; }
  res.writeHead(200, { 'content-type': contentType(file) });
  fs.createReadStream(file).pipe(res);
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const { port } = server.address();
const origin = `http://127.0.0.1:${port}`;
const browser = await chromium.launch({ args: ['--disable-web-security'] }).catch(() => chromium.launch({ channel: 'chrome', args: ['--disable-web-security'] }));
const failures = [];
const navSignatures = {};
const frames = {};
const burgers = {};

function fail(label, message) {
  failures.push(`${label}: ${message}`);
}

try {
  for (const width of widths) {
    for (const item of cases) {
      const label = `${width} ${item.user ? item.user.role : 'guest'} ${item.path}`;
      const page = await browser.newPage({ viewport: { width, height: 800 } });
      if (item.user) {
        await page.addInitScript((user) => {
          localStorage.setItem('user', JSON.stringify(user));
          localStorage.setItem('refresh_token', 'refresh-test');
          sessionStorage.setItem('access_token', 'access-test');
        }, item.user);
      }
      await page.route('**/*', (request) => {
        const url = request.request().url();
        if (url.startsWith(origin)) return request.continue();
        const json = (body) => request.fulfill({ status: 200, contentType: 'application/json', body });
        if (url.includes('/users/me')) return json(JSON.stringify(item.user || customer));
        if (url.includes('/token/refresh')) return json(JSON.stringify({ access: 'access-test', refresh: 'refresh-test' }));
        if (url.includes('/users/favorites')) return json(JSON.stringify([salon]));
        if (/\/businesses\/[^/]+\/?$/.test(url)) return json(JSON.stringify(salon));
        if (url.includes('/businesses/')) return json(JSON.stringify(list));
        return json('[]');
      });
      await page.goto(`${origin}${item.path}`, { waitUntil: 'domcontentloaded', timeout: 20000 });
      await page.waitForSelector('[data-testid="sessly-header-inner"]', { timeout: 8000 });
      await page.waitForTimeout(200);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (overflow > 2) fail(label, `horizontal overflow ${overflow}px`);

      const scroll = await page.evaluate(() => {
        const el = document.querySelector('[data-testid="sessly-footer"], .site-footer');
        if (!el) return { missing: true };
        const rect = el.getBoundingClientRect();
        return {
          missing: false,
          bottom: rect.bottom,
          view: window.innerHeight,
          scrollHeight: document.documentElement.scrollHeight,
        };
      });
      if (scroll.missing) fail(label, 'no footer to scroll to');
      else if (scroll.bottom > scroll.view + 8 && scroll.scrollHeight <= scroll.view + 8) {
        fail(label, 'page is clipped and does not scroll');
      } else if (scroll.scrollHeight > scroll.view + 40) {
        await page.mouse.move(24, 24);
        await page.mouse.wheel(0, 900);
        await page.waitForTimeout(120);
        const moved = await page.evaluate(() => window.scrollY);
        if (moved < 20) fail(label, 'mouse wheel did not scroll the document');
        const headerTop = await page.evaluate(() => {
          const header = document.querySelector('[data-testid="sessly-header"], header.topbar');
          return header ? header.getBoundingClientRect().top : 99;
        });
        if (Math.abs(headerTop) > 2) fail(label, `sticky nav is ${Math.round(headerTop)}px from the top while scrolling`);
        if (item.path === '/map') {
          const paint = await page.evaluate(() => {
            const header = document.querySelector('[data-testid="sessly-header"], header.topbar');
            const color = getComputedStyle(header).backgroundColor;
            const match = color.match(/rgba?\(([^)]+)\)/);
            const parts = match ? match[1].split(',').map((part) => Number(part.trim())) : [];
            const alpha = parts.length === 4 ? parts[3] : 1;
            return { color, alpha };
          });
          if (paint.alpha < 0.95) fail(label, `header background ${paint.color} is translucent`);
        }
        await page.locator('[data-testid="sessly-footer"], .site-footer').first().scrollIntoViewIfNeeded();
        const seen = await page.evaluate(() => {
          const el = document.querySelector('[data-testid="sessly-footer"], .site-footer');
          const rect = el.getBoundingClientRect();
          return rect.top < window.innerHeight && rect.bottom > 0;
        });
        if (!seen) fail(label, 'footer is not visible after scrolling');
      }

      const pinned = await page.evaluate(() => {
        const footer = document.querySelector('[data-testid="sessly-footer"], .site-footer');
        const header = document.querySelector('[data-testid="sessly-header"], header.topbar');
        if (!footer || !header) return { missing: true };
        const box = footer.getBoundingClientRect();
        const docBottom = box.bottom + window.scrollY;
        return {
          missing: false,
          gapBelow: document.documentElement.scrollHeight - docBottom,
          shortGap: document.documentElement.scrollHeight <= window.innerHeight + 8
            ? window.innerHeight - box.bottom
            : 0,
          sticky: getComputedStyle(header).position,
        };
      });
      if (pinned.missing) fail(label, 'header or footer missing for pin check');
      else {
        if (pinned.sticky !== 'sticky') fail(label, `nav is ${pinned.sticky}, expected sticky`);
        if (pinned.gapBelow > 8) fail(label, `gap under the footer ${Math.round(pinned.gapBelow)}px`);
        if (pinned.shortGap > 8) fail(label, `short page footer sits ${Math.round(pinned.shortGap)}px above the viewport`);
      }

      {
        const structure = await page.evaluate(() => {
          const main = document.querySelector('[data-testid="sessly-main"], main');
          const footer = document.querySelector('[data-testid="sessly-footer"], .site-footer');
          if (!main || !footer) return { mainH: 0, gap: -999, overlap: 'missing' };
          const footerBox = footer.getBoundingClientRect();
          let lowest = main.getBoundingClientRect().top;
          for (const el of main.querySelectorAll('*')) {
            const box = el.getBoundingClientRect();
            if (box.width < 2 || box.height < 2) continue;
            const style = getComputedStyle(el);
            if (style.position === 'fixed' || style.visibility === 'hidden') continue;
            lowest = Math.max(lowest, box.bottom);
          }
          const hits = [];
          for (const el of document.body.querySelectorAll('*')) {
            if (footer.contains(el) || el.contains(footer)) continue;
            const box = el.getBoundingClientRect();
            if (box.width < 8 || box.height < 8) continue;
            const style = getComputedStyle(el);
            if (style.position === 'fixed' || style.position === 'sticky' || style.visibility === 'hidden' || style.pointerEvents === 'none') continue;
            if (el.closest('[data-testid="sessly-header"], header.topbar')) continue;
            const overlaps = box.top < footerBox.bottom - 2 && box.bottom > footerBox.top + 2
              && box.left < footerBox.right - 2 && box.right > footerBox.left + 2;
            if (overlaps) hits.push((el.innerText || el.tagName || '').trim().slice(0, 40));
          }
          return {
            mainH: main.getBoundingClientRect().height,
            gap: footerBox.top - lowest,
            overlap: hits[0] || '',
          };
        });
        if (structure.mainH < 80) fail(label, 'main content collapsed');
        if (structure.gap < -2) fail(label, `footer starts ${Math.round(-structure.gap)}px before the last content`);
        if (structure.overlap) fail(label, `element overlaps the footer: ${structure.overlap}`);
      }

      if ((item.path === '/' || item.path === '/home') && !item.user && width === 1280) {
        navSignatures[item.path] = await page.evaluate(() => {
          const wide = document.querySelector('[data-testid="sessly-nav-wide"]');
          const links = [...(wide ? wide.querySelectorAll('a') : [])].filter((el) => {
            const box = el.getBoundingClientRect();
            return box.width > 2 && box.height > 2;
          });
          const sample = links.find((el) => (el.textContent || '').trim() === 'Mapa') || links[0];
          const style = sample ? getComputedStyle(sample) : null;
          return {
            labels: links.map((el) => (el.textContent || '').replace(/\s+/g, ' ').trim()),
            font: style ? style.fontFamily : '',
            size: style ? style.fontSize : '',
            weight: String(style ? style.fontWeight : ''),
          };
        });
      }

      if (width >= 900) {
        const nav = await page.evaluate(() => {
          const brand = document.querySelector('a[aria-label="Sessly, strona główna"]');
          const kids = brand ? [...brand.children].map((el) => el.getBoundingClientRect()).filter((r) => r.width > 2 && r.height > 2) : [];
          const links = [...document.querySelectorAll('[data-testid="sessly-nav-wide"] a')]
            .map((el) => el.getBoundingClientRect())
            .filter((r) => r.width > 2 && r.height > 2)
            .map((r) => r.y + r.height / 2);
          return {
            kids: kids.map((r) => ({ x: r.x, mid: r.y + r.height / 2 })),
            spread: links.length ? Math.max(...links) - Math.min(...links) : 99,
          };
        });
        if (nav.kids.length >= 2) {
          const [icon, word] = nav.kids;
          if (word.x < icon.x + 8) fail(label, 'logo word is not beside the mark');
          if (Math.abs(icon.mid - word.mid) > 8) fail(label, 'logo word is off the mark baseline');
        } else fail(label, 'brand mark and word are not both visible');
        if (nav.spread > 8) fail(label, `nav items are not on one baseline (${Math.round(nav.spread)}px)`);
      }
      if (width === 1280 && ['/', '/home', '/login', '/map', '/favorites'].includes(item.path)) {
        frames[item.path] = await page.evaluate(() => {
          const el = document.querySelector('[data-testid="sessly-header-inner"]');
          const box = el.getBoundingClientRect();
          return { left: Math.round(box.left), right: Math.round(box.right), lang: document.documentElement.lang };
        });
      }
      if ((item.path === '/' || item.path === '/home') && !item.user && width === 1280) {
        const cta = await page.evaluate(() => {
          const el = document.querySelector('a.sessly-cta');
          const active = document.querySelector('a.sessly-link-on');
          const read = (node) => {
            if (!node) return null;
            const style = getComputedStyle(node);
            return { color: style.color, bg: style.backgroundColor };
          };
          return { cta: read(el), active: read(active) };
        });
        if (!cta.cta || cta.cta.color !== 'rgb(255, 255, 255)') fail(label, `Załóż konto text is ${cta.cta && cta.cta.color}`);
        if (cta.active && cta.active.color === 'rgb(255, 255, 255)') fail(label, 'active nav pill text is white on a light background');
      }
      if (item.path === '/login' && !item.user && width === 1280) {
        await page.waitForSelector('[style*="ionicons"]', { timeout: 8000 });
        const icon = await page.evaluate(async () => {
          const el = document.querySelector('[style*="ionicons"]');
          if (!el) return { missing: true };
          await document.fonts.ready;
          const family = getComputedStyle(el).fontFamily;
          return { missing: false, family, loaded: document.fonts.check('16px ionicons') };
        });
        if (icon.missing) fail(label, 'password icon is missing');
        else if (!/ionicons/i.test(icon.family)) fail(label, `icon font is ${icon.family}`);
        else if (!icon.loaded) fail(label, 'ionicons is not loaded');
      }
      if (width === 390 && (item.path === '/' || item.path === '/home') && !item.user) {
        const toggle = page.getByTestId('sessly-nav-toggle');
        const box = await toggle.boundingBox();
        burgers[item.path] = box ? Math.round(box.x) : -1;
        await toggle.click();
        const opened = await page.evaluate(() => {
          const button = document.querySelector('[data-testid="sessly-nav-toggle"]');
          return {
            expanded: button?.getAttribute('aria-expanded'),
            glyph: (button?.textContent || '').trim(),
            locked: document.documentElement.classList.contains('sessly-menu-open')
              && getComputedStyle(document.documentElement).overflow === 'hidden',
          };
        });
        if (opened.expanded !== 'true' || opened.glyph !== '✕') fail(label, `open menu glyph is "${opened.glyph}"`);
        if (!opened.locked) fail(label, 'open menu does not lock background scroll');
        const menuFit = await page.evaluate(() => {
          const drawer = document.querySelector('[data-testid="sessly-nav-drawer"]');
          const link = [...(drawer ? drawer.querySelectorAll('a, button') : [])]
            .find((el) => (el.textContent || '').includes('Załóż konto'));
          if (!drawer || !link) return { missing: true };
          if (link.getBoundingClientRect().bottom > window.innerHeight - 1) link.scrollIntoView({ block: 'nearest' });
          const box = link.getBoundingClientRect();
          const drawerBox = drawer.getBoundingClientRect();
          return {
            missing: false,
            linkBottom: box.bottom,
            linkTop: box.top,
            view: window.innerHeight,
            drawerBottom: drawerBox.bottom,
            style: getComputedStyle(drawer).overscrollBehavior,
          };
        });
        if (menuFit.missing) fail(label, 'open menu is missing Załóż konto');
        else if (menuFit.linkBottom > menuFit.view + 1 || menuFit.linkTop < 0) {
          fail(label, 'Załóż konto is outside the open menu viewport');
        } else if (menuFit.drawerBottom > menuFit.view + 1) {
          fail(label, 'open menu extends past the window');
        }
        await toggle.click();
        const closed = await page.evaluate(() => getComputedStyle(document.documentElement).overflow);
        if (closed === 'hidden') fail(label, 'menu close leaves the page scroll locked');
      }

      if (width <= 768) {
        const toggle = await page.getByTestId('sessly-nav-toggle').boundingBox();
        if (!toggle || toggle.width < 20) fail(label, 'hamburger is missing');
        const wide = await page.getByTestId('sessly-nav-wide').boundingBox();
        if (wide && wide.height > 0 && wide.width > 40) fail(label, 'desktop nav is still visible on a narrow screen');
      }
      if (item.landing && width === 1280) {
        const edges = await page.evaluate(() => {
          const biz = document.querySelector('.biz');
          const column = document.querySelector('.foot-grid');
          if (!biz || !column) return { missing: true };
          const pad = getComputedStyle(column);
          const box = column.getBoundingClientRect();
          const dark = biz.getBoundingClientRect();
          return {
            missing: false,
            bizLeft: Math.round(dark.left),
            bizRight: Math.round(dark.right),
            contentLeft: Math.round(box.left + parseFloat(pad.paddingLeft)),
            contentRight: Math.round(box.right - parseFloat(pad.paddingRight)),
          };
        });
        if (edges.missing) fail(label, 'salon banner or footer column is missing');
        else if (Math.abs(edges.bizLeft - edges.contentLeft) > 1 || Math.abs(edges.bizRight - edges.contentRight) > 1) {
          fail(label, `salon banner ${edges.bizLeft}–${edges.bizRight} is off the column ${edges.contentLeft}–${edges.contentRight}`);
        }
        const offer = await page.evaluate(() => {
          const el = document.querySelector('.biz .btn');
          if (!el) return { missing: true };
          const style = getComputedStyle(el);
          return { missing: false, color: style.color, bg: style.backgroundColor };
        });
        if (offer.missing) fail(label, 'Oferta dla firm is missing');
        else if (offer.color === 'rgb(255, 255, 255)' || offer.bg === 'rgb(255, 255, 255)' && offer.color === 'rgb(255, 255, 255)') {
          fail(label, `Oferta dla firm is ${offer.color} on ${offer.bg}`);
        } else if (offer.bg !== 'rgb(255, 255, 255)') {
          fail(label, `Oferta dla firm background is ${offer.bg}`);
        } else if (offer.color === 'rgb(255, 255, 255)') {
          fail(label, 'Oferta dla firm text is white on white');
        }
      }
      await page.close();
    }
  }

  for (const item of [
    { path: '/', landing: true },
    { path: '/home', landing: false },
  ]) {
    const label = `427 short ${item.path}`;
    const page = await browser.newPage({ viewport: { width: 427, height: 270 } });
    await page.route('**/*', (request) => {
      const url = request.request().url();
      if (url.startsWith(origin)) return request.continue();
      return request.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
    });
    await page.goto(`${origin}${item.path}`, { waitUntil: 'domcontentloaded', timeout: 20000 });
    await page.waitForSelector('[data-testid="sessly-header-inner"]', { timeout: 8000 });
    await page.waitForTimeout(250);
    await page.evaluate(() => window.scrollTo(0, 400));
    await page.getByTestId('sessly-nav-toggle').click();
    const before = await page.evaluate(() => window.scrollY);
    await page.mouse.move(80, 160);
    await page.mouse.wheel(0, 400);
    await page.waitForTimeout(80);
    const after = await page.evaluate(() => {
      const drawer = document.querySelector('[data-testid="sessly-nav-drawer"]');
      const link = [...drawer.querySelectorAll('a')].find((el) => (el.textContent || '').includes('Załóż konto'));
      const pageY = window.scrollY;
      drawer.scrollTop = drawer.scrollHeight;
      const box = link.getBoundingClientRect();
      const drawerBox = drawer.getBoundingClientRect();
      return {
        scrollY: pageY,
        locked: getComputedStyle(document.documentElement).overflow === 'hidden',
        linkBottom: box.bottom,
        linkTop: box.top,
        drawerBottom: drawerBox.bottom,
        view: window.innerHeight,
        glyph: document.querySelector('[data-testid="sessly-nav-toggle"]').textContent.trim(),
      };
    });
    if (!after.locked) fail(label, 'background scroll is not locked');
    if (Math.abs(after.scrollY - before) > 1) fail(label, 'wheel over the menu moved the page');
    if (after.linkBottom > after.view + 1 || after.linkTop < 0) fail(label, 'Załóż konto is cut off in the short menu');
    if (after.drawerBottom > after.view + 1) fail(label, 'menu overlay is taller than the window');
    if (after.glyph !== '✕') fail(label, `menu glyph is ${after.glyph}`);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[data-testid="sessly-header-inner"]');
    const reset = await page.evaluate(() => ({
      open: document.documentElement.classList.contains('sessly-menu-open'),
      overflow: getComputedStyle(document.documentElement).overflow,
      expanded: document.querySelector('[data-testid="sessly-nav-toggle"]')?.getAttribute('aria-expanded'),
    }));
    if (reset.open || reset.overflow === 'hidden' || reset.expanded === 'true') {
      fail(label, 'reload left the menu open or the page locked');
    }
    await page.close();
  }
} finally {
  await browser.close();
  server.close();
}

const landingNav = navSignatures['/'];
const homeNav = navSignatures['/home'];
if (!landingNav || !homeNav) fail('nav', 'landing and /home nav were not both measured');
else {
  const sameLabels = landingNav.labels.join('|') === homeNav.labels.join('|');
  if (!sameLabels) fail('nav', `landing [${landingNav.labels.join(', ')}] differs from /home [${homeNav.labels.join(', ')}]`);
  if (landingNav.font !== homeNav.font) fail('nav', `font ${landingNav.font} vs ${homeNav.font}`);
  if (landingNav.size !== homeNav.size) fail('nav', `size ${landingNav.size} vs ${homeNav.size}`);
  if (landingNav.weight !== homeNav.weight) fail('nav', `weight ${landingNav.weight} vs ${homeNav.weight}`);
}

const framePaths = ['/', '/home', '/login', '/map', '/favorites'];
const baseFrame = frames['/home'];
if (!baseFrame) fail('frame', 'missing /home header frame');
else {
  for (const path of framePaths) {
    const frame = frames[path];
    if (!frame) fail('frame', `missing header frame for ${path}`);
    else if (frame.left !== baseFrame.left || frame.right !== baseFrame.right) {
      fail('frame', `${path} header is ${frame.left}–${frame.right}, /home is ${baseFrame.left}–${baseFrame.right}`);
    }
    if (frame && frame.lang !== 'pl') fail('frame', `${path} html lang is ${frame.lang}`);
  }
}
if (burgers['/'] == null || burgers['/home'] == null) fail('nav', 'missing hamburger position');
else if (Math.abs(burgers['/'] - burgers['/home']) > 1) {
  fail('nav', `hamburger x is ${burgers['/']} on the landing and ${burgers['/home']} on /home`);
}

if (failures.length) {
  console.error(failures.join('\n'));
  process.exit(1);
}
console.log(`web layout check passed (${widths.length} widths, ${cases.length} pages)`);
