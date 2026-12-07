/**
 * Salon photos survive an expired signed URL in the baked homepage, and still
 * render on the salon page, search results and map cards. A salon with no
 * photo keeps the letter fallback.
 *
 * The homepage HTML from the last deploy embeds Neon signed URLs. They 403
 * after 24 hours (or at once when the storage key rotates). Safari then drops
 * the image and leaves the first letter on the grey placeholder.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(path.join(path.dirname(fileURLToPath(import.meta.url)), '../package.json'));
const { chromium, webkit, devices } = require('playwright');

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const shots = '/opt/cursor/artifacts';
const DEAD_HOST = 'expired.sessly.test';

const customer = {
  id: '1',
  username: 'norbert',
  first_name: 'Norbert',
  email: 'norbert@example.com',
  email_verified: true,
  role: 'customer',
};

const noPhoto = {
  id: 'no-photo',
  name: 'Bez Zdjecia',
  localized_name: 'Bez Zdjecia',
  slug: 'bez-zdjecia',
  category: 'other',
  category_label: 'Inne',
  city: 'Słupsk',
  address_line1: 'Testowa 1',
  description: 'Salon bez zdjęcia',
  localized_description: 'Salon bez zdjęcia',
  services_count: 0,
  is_active: true,
  cover_image: null,
  logo_url: null,
  images: [],
  latitude: 54.46,
  longitude: 17.03,
  rating_avg: null,
  rating_count: 0,
};

function isFile(candidate) {
  return Boolean(candidate) && fs.existsSync(candidate) && fs.statSync(candidate).isFile();
}

function contentType(file) {
  if (file.endsWith('.js')) return 'text/javascript';
  if (file.endsWith('.css')) return 'text/css';
  if (file.endsWith('.html')) return 'text/html';
  if (file.endsWith('.woff2')) return 'font/woff2';
  if (file.endsWith('.png')) return 'image/png';
  if (file.endsWith('.webp')) return 'image/webp';
  if (file.endsWith('.svg')) return 'image/svg+xml';
  if (file.endsWith('.ico')) return 'image/x-icon';
  return 'application/octet-stream';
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

const vercel = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));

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

function poisonSignedUrls(html) {
  return html.replace(/https:\/\/br-little-art[^"'\\\s]*/g, `https://${DEAD_HOST}/photo.webp`);
}

function corsHeaders(request) {
  const origin = request.headers()['origin'] || '*';
  return {
    'access-control-allow-origin': origin,
    'access-control-allow-credentials': 'true',
    'access-control-allow-methods': 'GET, POST, PATCH, DELETE, OPTIONS',
    'access-control-allow-headers': request.headers()['access-control-request-headers'] || 'authorization, content-type, accept',
    vary: 'Origin',
  };
}

function isBusinessList(url) {
  const pathName = new URL(url).pathname.replace(/\/+$/, '');
  return pathName.endsWith('/businesses');
}

function augmentList(body) {
  const payload = JSON.parse(body.toString('utf8'));
  const rows = Array.isArray(payload) ? payload : payload.results;
  if (!Array.isArray(rows)) return body;
  if (!rows.some((item) => item.slug === noPhoto.slug)) rows.push(noPhoto);
  return Buffer.from(JSON.stringify(payload));
}

if (!isFile(path.join(dist, 'index.html')) || !isFile(path.join(dist, 'marketplace/home.js')) || !isFile(path.join(dist, 'marketplace/catalogPaint.js'))) {
  console.error('Missing dist marketplace build. Export the web build first.');
  process.exit(1);
}

const csp = ((vercel.headers || [])
  .flatMap((entry) => entry.headers || [])
  .find((header) => header.key === 'Content-Security-Policy')?.value || '')
  .replace(/;?\s*upgrade-insecure-requests/g, '');

const server = http.createServer((req, res) => {
  const url = new URL(req.url || '/', 'http://127.0.0.1');
  const file = resolveFile(url.pathname);
  if (!file) {
    res.writeHead(404);
    res.end('missing');
    return;
  }
  const type = contentType(file);
  const headers = { 'content-type': type };
  if (type === 'text/html' && csp) headers['content-security-policy'] = csp;
  if (file.endsWith('index.html') && (url.pathname === '/' || url.pathname === '/index.html')) {
    const html = poisonSignedUrls(fs.readFileSync(file, 'utf8'));
    res.writeHead(200, headers);
    res.end(html);
    return;
  }
  res.writeHead(200, headers);
  fs.createReadStream(file).pipe(res);
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
fs.mkdirSync(shots, { recursive: true });

const failures = [];
function fail(label, message) {
  failures.push(`${label}: ${message}`);
  console.error(`FAIL ${label}: ${message}`);
}

async function expectRatio(page, selector, label, what) {
  const ratio = await page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const box = el.getBoundingClientRect();
    return box.height > 0 ? box.width / box.height : null;
  }, selector);
  if (ratio == null || Math.abs(ratio - 1.5) > 0.08) {
    fail(label, `${what} ratio is ${ratio}, expected 3:2`);
  }
}

async function expectNoOverflow(page, label, what) {
  const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (extra > 2) fail(label, `${what} overflows by ${extra}px`);
}

async function installApi(context, cleomed) {
  await context.route('https://api.sessly.pl/**', async (route) => {
    const request = route.request();
    if (request.method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: corsHeaders(request) });
      return;
    }
    const url = request.url();
    const headers = { ...corsHeaders(request), 'content-type': 'application/json' };
    if (url.includes('/users/favorites')) {
      await route.fulfill({ status: 200, headers, body: JSON.stringify([cleomed]) });
      return;
    }
    if (url.includes('/users/me')) {
      await route.fulfill({ status: 200, headers, body: JSON.stringify(customer) });
      return;
    }
    if (url.includes('/appointments') || url.includes('/notifications') || url.includes('/token/')) {
      await route.fulfill({ status: 200, headers, body: '[]' });
      return;
    }
    const response = await route.fetch();
    let body = await response.body();
    if (request.method() === 'GET' && isBusinessList(url)) body = augmentList(body);
    const responseHeaders = { ...response.headers(), ...corsHeaders(request) };
    delete responseHeaders['content-encoding'];
    delete responseHeaders['content-length'];
    await route.fulfill({ status: response.status(), headers: responseHeaders, body });
  });
  await context.route(`https://${DEAD_HOST}/**`, (route) => route.fulfill({
    status: 403,
    contentType: 'application/xml',
    body: '<?xml version="1.0" encoding="UTF-8"?><Error><Code>InvalidAccessKeyId</Code><Message>The AWS Access Key Id you provided does not exist in our records.</Message></Error>',
  }));
}

async function readCards(page) {
  return page.evaluate(() => {
    const cards = [...document.querySelectorAll('.feature, .card, [data-testid="salon-card-feature"], [data-testid="salon-card-grid"]')];
    return cards.map((card) => {
      const media = card.querySelector('.feature-media, .media, [data-testid="salon-media"]');
      const img = media?.querySelector('img') || null;
      return {
        text: (card.innerText || '').replace(/\s+/g, ' ').slice(0, 160),
        hasImg: Boolean(img),
        nw: img ? img.naturalWidth : 0,
        src: img ? (img.currentSrc || img.src || '') : '',
      };
    });
  });
}

async function focusCard(page, text) {
  const card = page.locator('.feature, .card, [data-testid="salon-card-feature"], [data-testid="salon-card-grid"]').filter({ hasText: text }).first();
  await card.scrollIntoViewIfNeeded();
  const img = card.locator('img').first();
  if (await img.count()) {
    await img.evaluate((node) => node.scrollIntoView({ block: 'center', inline: 'nearest' }));
  }
  return card;
}

async function shot(page, name) {
  const file = path.join(shots, `${name}.png`);
  await page.waitForTimeout(400);
  await page.screenshot({ path: file, fullPage: false });
  return file;
}

const list = await fetch('https://api.sessly.pl/api/businesses/', { headers: { Accept: 'application/json' } }).then((response) => {
  if (!response.ok) throw new Error(`business list ${response.status}`);
  return response.json();
});
const cleomed = (Array.isArray(list) ? list : list.results || []).find((item) => item.slug === 'cleomed');
if (!cleomed?.cover_image && !cleomed?.logo_url) {
  console.error('CleoMed has no photo in the API, so the preview cannot prove a rendered salon image.');
  process.exit(1);
}

const poisonedHome = await fetch(`${origin}/`).then((response) => response.text());
if (!poisonedHome.includes(DEAD_HOST) || !poisonedHome.includes('type="module" src="/marketplace/home.js"')) {
  console.error('Preview homepage is still serving a live signed URL, or home.js is not a module.');
  process.exit(1);
}

const engines = [
  { name: 'webkit-iphone13', engine: webkit, context: { ...devices['iPhone 13'] } },
  { name: 'chromium-390', engine: chromium, context: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } },
  { name: 'chromium-1440', engine: chromium, context: { viewport: { width: 1440, height: 900 } } },
];

async function checkTouchCrop(context, origin) {
  const cropPage = await context.newPage();
  const owner = { ...customer, role: 'business_owner' };
  await cropPage.addInitScript((user) => {
    sessionStorage.setItem('access_token', 'preview-token');
    sessionStorage.setItem('user', JSON.stringify(user));
  }, owner);
  await cropPage.route('https://api.sessly.pl/**', async (route) => {
    const request = route.request();
    if (request.method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: corsHeaders(request) });
      return;
    }
    const url = request.url();
    const headers = { ...corsHeaders(request), 'content-type': 'application/json' };
    if (url.includes('/users/me')) {
      await route.fulfill({ status: 200, headers, body: JSON.stringify(owner) });
      return;
    }
    if (url.includes('/businesses/my-business')) {
      await route.fulfill({
        status: 200,
        headers,
        body: JSON.stringify([{
          id: '9',
          name: 'CleoMed',
          slug: 'cleomed',
          phone_number: '500600700',
          address_line1: 'Wileńska 39',
          city: 'Słupsk',
          postal_code: '76-200',
          description: 'Opis',
          brand_color: '#8B5CF6',
          logo_url: null,
          cover_image: null,
        }]),
      });
      return;
    }
    await route.fulfill({ status: 200, headers, body: request.method() === 'GET' ? '[]' : '{}' });
  });
  await cropPage.goto(`${origin}/business/edit-profile`, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await cropPage.locator('[data-testid="salon-cover-file"]').setInputFiles(path.join(root, 'assets/images/sessly-mark.png'), { timeout: 15000 });
  await cropPage.locator('[data-testid="salon-crop"]').waitFor({ timeout: 10000 });
  const stage = cropPage.locator('[data-testid="crop-stage"]');
  const box = await stage.boundingBox();
  if (!box) fail('webkit-iphone13', 'crop stage has no box');
  else {
    const touch = cropPage.waitForFunction(() => window.__cropTouch === 'touchstart', null, { timeout: 3000 }).catch(() => null);
    await cropPage.evaluate(() => {
      window.__cropTouch = '';
      document.querySelector('[data-testid="crop-stage"]')?.addEventListener('touchstart', () => { window.__cropTouch = 'touchstart'; }, { once: true });
    });
    await cropPage.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    if (!(await touch)) fail('webkit-iphone13', 'crop stage did not receive touchstart');
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    await cropPage.mouse.move(x, y);
    await cropPage.mouse.down();
    await cropPage.mouse.move(x + 36, y + 24, { steps: 6 });
    await cropPage.mouse.up();
  }
  await cropPage.locator('[data-testid="crop-zoom"]').evaluate((el) => {
    el.value = '1.35';
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await cropPage.screenshot({ path: path.join(shots, 'webkit-iphone13-crop.png') });
  await cropPage.locator('[data-testid="crop-apply"]').click();
  await cropPage.locator('[data-testid="salon-crop"]').waitFor({ state: 'detached', timeout: 10000 });
  const preview = await cropPage.evaluate(() => {
    const picker = document.querySelector('[data-testid="salon-banner-preview"]')
      || [...document.querySelectorAll('img')].find((img) => (img.currentSrc || '').startsWith('blob:'));
    if (!picker) return null;
    const box = picker.getBoundingClientRect();
    return { w: box.width, h: box.height, ratio: box.height ? box.width / box.height : 0 };
  });
  if (!preview || Math.abs(preview.ratio - 1.5) > 0.12) {
    fail('webkit-iphone13', `cropped cover preview ratio is ${JSON.stringify(preview)}`);
  }
  await cropPage.locator('[data-testid="salon-banner-preview"]').scrollIntoViewIfNeeded();
  await cropPage.screenshot({ path: path.join(shots, 'webkit-iphone13-crop-result.png') });
  await cropPage.close();
}

const selected = process.env.PHOTO_ENGINE
  ? engines.filter((item) => item.name === process.env.PHOTO_ENGINE)
  : engines;

try {
  for (const target of selected) {
    const browser = await target.engine.launch();
    const context = await browser.newContext(target.context);
    await installApi(context, cleomed);
    const page = await context.newPage();
    const consoleErrors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error' && !msg.text().includes(DEAD_HOST) && !msg.text().includes('interest-cohort') && !msg.text().includes('403')) {
        consoleErrors.push(msg.text().slice(0, 240));
      }
    });

    page.on('pageerror', (error) => consoleErrors.push(`pageerror ${error.message}`));
    page.on('requestfailed', (request) => {
      const url = request.url();
      if (!url.includes(DEAD_HOST)) consoleErrors.push(`failed ${request.failure()?.errorText} ${url.slice(0, 180)}`);
    });
    await page.goto(`${origin}/`, { waitUntil: 'domcontentloaded', timeout: 45000 });
    try {
    await page.waitForFunction((dead) => {
      const cards = [...document.querySelectorAll('.feature, .card')];
      const photo = cards.find((card) => (card.innerText || '').includes('CleoMed'));
      const bare = cards.find((card) => (card.innerText || '').includes('Bez Zdjecia'));
      const img = photo?.querySelector('img');
      const bareImg = bare?.querySelector('img');
      return Boolean(photo && img && img.naturalWidth > 0 && !(img.currentSrc || img.src).includes(dead) && bare && !bareImg);
    }, DEAD_HOST, { timeout: 20000 });
    } catch (error) {
      const debug = await page.evaluate(() => ({
        cards: [...document.querySelectorAll('.feature, .card')].map((card) => ({
          text: (card.innerText || '').replace(/\s+/g, ' ').slice(0, 120),
          html: card.querySelector('.feature-media, .media')?.innerHTML?.slice(0, 300) || '',
        })),
        imgs: [...document.querySelectorAll('img')].map((img) => ({
          nw: img.naturalWidth,
          src: (img.currentSrc || img.src || '').slice(0, 140),
        })),
      }));
      console.error(JSON.stringify({ consoleErrors, debug }, null, 2));
      throw error;
    }
    const homeCards = await readCards(page);
    const photoCard = homeCards.find((card) => card.text.includes('CleoMed'));
    const bareCard = homeCards.find((card) => card.text.includes('Bez Zdjecia'));
    if (!photoCard || photoCard.nw <= 0 || photoCard.src.includes(DEAD_HOST)) {
      fail(target.name, `homepage photo did not replace the expired URL: ${JSON.stringify(photoCard)}`);
    }
    if (!bareCard || bareCard.hasImg) {
      fail(target.name, `homepage letter fallback missing: ${JSON.stringify(bareCard)}`);
    }
    await focusCard(page, 'CleoMed');
    await expectRatio(page, '.feature-media', target.name, 'homepage cover');
    await expectNoOverflow(page, target.name, 'homepage');
    await shot(page, `${target.name}-home`);
    await page.locator('.feature, .card').filter({ hasText: 'Bez Zdjecia' }).first().scrollIntoViewIfNeeded();
    await shot(page, `${target.name}-no-photo`);

    await page.goto(`${origin}/home`, { waitUntil: 'domcontentloaded', timeout: 45000 });
    await page.waitForFunction(() => {
      const cards = [...document.querySelectorAll('[data-testid="salon-card-feature"], [data-testid="salon-card-grid"]')];
      const photo = cards.find((card) => (card.innerText || '').includes('CleoMed'));
      const img = photo?.querySelector('img');
      return Boolean(img && img.naturalWidth > 0);
    }, null, { timeout: 20000 });
    const searchCards = await readCards(page);
    const searchPhoto = searchCards.find((card) => card.text.includes('CleoMed'));
    const searchBare = searchCards.find((card) => card.text.includes('Bez Zdjecia'));
    if (!searchPhoto || searchPhoto.nw <= 0) fail(target.name, `search photo missing: ${JSON.stringify(searchPhoto)}`);
    if (!searchBare || searchBare.hasImg) fail(target.name, `search letter fallback missing: ${JSON.stringify(searchBare)}`);
    await page.locator('[data-testid="salon-card-feature"], [data-testid="salon-card-grid"]').filter({ hasText: 'CleoMed' }).first().scrollIntoViewIfNeeded();
    await expectRatio(page, '[data-testid="salon-media"]', target.name, 'search card');
    await expectNoOverflow(page, target.name, 'search');
    await shot(page, `${target.name}-search`);

    await page.goto(`${origin}/map`, { waitUntil: 'domcontentloaded', timeout: 45000 });
    await page.waitForFunction(() => {
      const cards = [...document.querySelectorAll('[data-testid="salon-card-feature"], [data-testid="salon-card-grid"]')];
      const photo = cards.find((card) => (card.innerText || '').includes('CleoMed'));
      const img = photo?.querySelector('img');
      return Boolean(img && img.naturalWidth > 0);
    }, null, { timeout: 20000 });
    const mapCards = await readCards(page);
    const mapPhoto = mapCards.find((card) => card.text.includes('CleoMed'));
    if (!mapPhoto || mapPhoto.nw <= 0) fail(target.name, `map card photo missing: ${JSON.stringify(mapPhoto)}`);
    await page.locator('[data-testid="salon-card-feature"], [data-testid="salon-card-grid"]').filter({ hasText: 'CleoMed' }).first().scrollIntoViewIfNeeded();
    await expectRatio(page, '[data-testid="salon-media"]', target.name, 'map card');
    await shot(page, `${target.name}-map`);

    await page.goto(`${origin}/business/cleomed`, { waitUntil: 'domcontentloaded', timeout: 45000 });
    try {
      await page.waitForFunction(() => {
        const hero = document.querySelector('.sessly-hero-photo');
        const logo = [...document.querySelectorAll('img')].find((node) => (node.currentSrc || node.src || '').includes('/logos/'));
        return Boolean(hero && hero.naturalWidth > 0 && logo && logo.naturalWidth > 0);
      }, null, { timeout: 20000 });
    } catch (error) {
      const images = await page.evaluate(() => [...document.querySelectorAll('img')].map((node) => ({
        nw: node.naturalWidth,
        complete: node.complete,
        src: (node.currentSrc || node.src || '').slice(0, 180),
      })));
      fail(target.name, `salon photo did not decode: ${JSON.stringify(images)}`);
      await shot(page, `${target.name}-salon`);
      await browser.close();
      continue;
    }
    await expectRatio(page, '.sessly-hero', target.name, 'salon hero');
    await expectNoOverflow(page, target.name, 'salon');
    const logoShot = page.locator('img[src*="/logos/"]').first();
    const logoBox = await logoShot.boundingBox();
    if (!logoBox || Math.abs(logoBox.width / logoBox.height - 1) > 0.08) {
      fail(target.name, `logo is not square: ${JSON.stringify(logoBox)}`);
    }
    await logoShot.screenshot({ path: path.join(shots, `${target.name}-logo.png`) });
    await shot(page, `${target.name}-salon`);

    const favorites = await context.newPage();
    await favorites.addInitScript((user) => {
      sessionStorage.setItem('access_token', 'preview-token');
      sessionStorage.setItem('user', JSON.stringify(user));
    }, customer);
    await favorites.goto(`${origin}/favorites`, { waitUntil: 'domcontentloaded', timeout: 45000 });
    try {
    await favorites.waitForFunction(() => {
      const card = [...document.querySelectorAll('[data-testid="salon-card-feature"], [data-testid="salon-card-grid"]')]
        .find((node) => (node.innerText || '').includes('CleoMed'));
      const img = card?.querySelector('img');
      return Boolean(img && img.naturalWidth > 0);
    }, null, { timeout: 20000 });
    } catch (error) {
      const text = await favorites.locator('body').innerText().catch(() => '');
      fail(target.name, `favourites did not render a photo: ${text.replace(/\s+/g, ' ').slice(0, 300)}`);
      await shot(favorites, `${target.name}-favorites`);
      await browser.close();
      continue;
    }
    const favoriteCards = await readCards(favorites);
    const favorite = favoriteCards.find((card) => card.text.includes('CleoMed'));
    if (!favorite || favorite.nw <= 0) fail(target.name, `favourites photo missing: ${JSON.stringify(favorite)}`);
    await shot(favorites, `${target.name}-favorites`);

    const unexpected = consoleErrors.filter((line) => !/favicon|net::ERR_FAILED|403|post message|401/.test(line));
    if (unexpected.length) console.error(`${target.name} console: ${unexpected.slice(0, 6).join(' | ')}`);

    if (target.name === 'webkit-iphone13') await checkTouchCrop(context, origin);
    await browser.close();
  }
} finally {
  server.close();
}

if (failures.length) {
  console.error(`\n${failures.length} photo check(s) failed.`);
  process.exit(1);
}
console.log('Salon photos render after an expired signature, and the letter fallback stays for a salon with no photo.');
