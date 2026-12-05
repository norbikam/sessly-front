/**
 * Logged-out, client and salon menus on the phone drawer and the desktop bar.
 * Static pages must also pick up a stored session.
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

const customer = { id: '1', username: 'norbert', first_name: 'Norbert', email: 'norbert@example.com', email_verified: true, role: 'customer' };
const owner = { id: '2', username: 'salon', first_name: 'Anna', email: 'anna@example.com', email_verified: true, role: 'business_owner' };

function isFile(candidate) {
  return Boolean(candidate) && fs.existsSync(candidate) && fs.statSync(candidate).isFile();
}
function staticFile(pathname) {
  const relative = decodeURIComponent(pathname).replace(/^\/+/, '').replace(/\/+$/, '');
  if (!relative) return path.join(dist, 'index.html');
  for (const candidate of [path.join(dist, relative), path.join(dist, `${relative}.html`), path.join(dist, relative, 'index.html')]) {
    if (isFile(candidate)) return candidate;
  }
  return null;
}
function resolveFile(urlPath) {
  const pathname = decodeURIComponent(urlPath.split('?')[0]) || '/';
  return staticFile(pathname) || null;
}

const server = http.createServer((req, res) => {
  const file = resolveFile(new URL(req.url || '/', 'http://127.0.0.1').pathname);
  if (!isFile(file)) { res.writeHead(404); res.end('missing'); return; }
  const type = file.endsWith('.js') ? 'text/javascript' : file.endsWith('.css') ? 'text/css' : 'text/html';
  res.writeHead(200, { 'content-type': type });
  fs.createReadStream(file).pipe(res);
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const problems = [];

function install(page, person) {
  return page.addInitScript((user) => {
    if (!user) return;
    localStorage.setItem('user', JSON.stringify(user));
    localStorage.setItem('refresh_token', 'refresh-test');
    sessionStorage.setItem('access_token', 'access-test');
  }, person);
}

async function routeApi(page, person) {
  await page.route('**/*', (route) => {
    const url = route.request().url();
    if (url.startsWith(origin)) return route.continue();
    const json = (body) => route.fulfill({ status: 200, contentType: 'application/json', body });
    if (url.includes('/users/me')) return json(JSON.stringify(person || {}));
    if (url.includes('/token/refresh')) return json(JSON.stringify({ access: 'access-test', refresh: 'refresh-test' }));
    return json('[]');
  });
}

async function openDrawer(page) {
  await page.getByTestId('sessly-nav-toggle').click();
  await page.getByTestId('sessly-nav-drawer').waitFor({ state: 'visible' });
}

async function check(browserType, width, person, routePath, expect) {
  const browser = await browserType.launch();
  const page = await browser.newPage({ viewport: { width, height: 844 }, hasTouch: width < 500, deviceScaleFactor: width < 500 ? 3 : 1 });
  await install(page, person);
  await routeApi(page, person);
  const label = `${width} ${person ? person.role : 'guest'} ${routePath}`;
  await page.goto(origin + routePath, { waitUntil: 'networkidle', timeout: 25000 });
  const menu = width < 500
    ? await (async () => { await openDrawer(page); return page.getByTestId('sessly-nav-drawer'); })()
    : page.getByTestId('sessly-nav-wide');
  const text = await menu.innerText();
  for (const word of expect.has) {
    if (!text.includes(word)) problems.push(`${label}: missing ${word}`);
  }
  for (const word of expect.lacks) {
    if (text.includes(word)) problems.push(`${label}: still shows ${word}`);
  }
  if (width < 500 && !person) {
    const login = menu.locator('a', { hasText: 'Zaloguj się' });
    const register = menu.locator('a', { hasText: 'Załóż konto' });
    const boxes = await Promise.all([login.boundingBox(), register.boundingBox()]);
    const styles = await login.evaluate((el) => {
      const style = getComputedStyle(el);
      return { border: style.borderTopColor, bg: style.backgroundColor, h: Math.round(el.getBoundingClientRect().height) };
    });
    if (!boxes[0] || boxes[0].height < 48) problems.push(`${label}: login button is shorter than 48`);
    if (!boxes[1] || Math.abs(boxes[0].width - boxes[1].width) > 2) problems.push(`${label}: auth buttons differ in width`);
    if (styles.bg !== 'rgb(255, 255, 255)') problems.push(`${label}: login is not an outlined button`);
  }
  if (person?.role === 'business_owner') {
    const brand = await page.locator('a.sessly-brand').getAttribute('href');
    if (!brand || !brand.endsWith('/business')) problems.push(`${label}: logo goes to ${brand}`);
  }
  await browser.close();
}

if (!isFile(path.join(dist, 'index.html'))) {
  console.error('Missing dist. Export the web build first.');
  process.exit(1);
}

try {
  const cases = [
    [390, null, '/home', { has: ['Szukaj', 'Zaloguj się', 'Załóż konto'], lacks: ['Panel salonu', 'Wyloguj'] }],
    [1440, null, '/', { has: ['Zaloguj się', 'Załóż konto', 'Szukaj'], lacks: ['Wyloguj'] }],
    [390, customer, '/home', { has: ['Szukaj', 'Wizyty', 'Konto', 'Wyloguj się'], lacks: ['Zaloguj się', 'Panel salonu'] }],
    [1440, customer, '/cennik', { has: ['Norbert', 'Szukaj'], lacks: ['Zaloguj się', 'Panel salonu'] }],
    [390, owner, '/business', { has: ['Panel salonu', 'Rezerwacje', 'Usługi', 'Wyloguj się'], lacks: ['Szukaj', 'Ulubione', 'Wizyty', 'Zaloguj się'] }],
    [1440, owner, '/dla-firm', { has: ['Panel salonu', 'Płatności', 'Anna'], lacks: ['Szukaj', 'Dla firm', 'Zaloguj się'] }],
  ];
  for (const [width, person, routePath, expect] of cases) {
    const engine = width < 500 ? webkit : chromium;
    await check(engine, width, person, routePath, expect);
  }
} finally {
  server.close();
}

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log('header menus ok');
