#!/usr/bin/env node
/**
 * After `expo export --platform web`, publish the marketplace homepage,
 * /dla-firm, and crawler-friendly /privacy, /terms and /usun-konto pages.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { COMPANY_IMPRINT } from '../constants/companyImprint.ts';
import { isHiddenCategory } from '../utils/categoryVisibility.ts';
import { publishMarketplace } from './marketplace-page.mjs';
import { headerHtml, sessionBootSnippet } from '../web-landing/header.js';
import { inlineChrome } from './inline-chrome.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'dist');
const landingDir = path.join(root, 'web-landing');
const legalDir = path.join(root, 'docs', 'legal');

const SITE_URL = (process.env.EXPO_PUBLIC_WEB_URL || 'https://sessly.pl').replace(/\/+$/, '');
const OG_IMAGE = `${SITE_URL}/brand/sessly-mark.png`;
const GSC_TOKEN = (process.env.EXPO_PUBLIC_GOOGLE_SITE_VERIFICATION || '').trim();
const SITEMAP_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/i;

const PRIVATE_ROBOTS_PATHS = [
  '/account',
  '/appointment',
  '/notifications',
  '/forgot-password',
  '/auth/google/callback',
  '/verify-email',
  '/verify-phone',
  '/business/edit-profile',
  '/business/manage-services',
  '/business/opening-hours',
  '/business/schedule',
  '/business/gallery',
  '/business/staff',
  '/business/staff-home',
  '/business/staff-hours',
  '/business/staff-stats',
  '/business/locations',
  '/business/onboarding',
  '/business/subscription',
  '/business/add-location',
  '/business/categories',
  '/business/service-form',
];

function mustExist(filePath, label) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Missing ${label}: ${filePath}`);
  }
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatInline(value) {
  return escapeHtml(value)
    .replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+|\/(?!\/)[^\s)]+)\)/g, '<a href="$2" rel="noopener noreferrer">$1</a>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
}

function mdToHtmlDocument({ title, description, slug, markdown, extraFooter = '' }) {
  const body = markdown
    .replace(/^#\s+(.+)$/m, '')
    .trim()
    .split(/\n{2,}/)
    .map((block) => {
      const trimmed = block.trim();
      if (!trimmed) return '';
      if (/^\*\*Ostatnia aktualizacja:/.test(trimmed) || /^Ostatnia aktualizacja:/.test(trimmed)) {
        return `<p class="meta">${escapeHtml(trimmed.replace(/\*\*/g, ''))}</p>`;
      }
      if (/^###\s+/.test(trimmed)) {
        const text = trimmed.replace(/^###\s+/, '');
        const id = /§\s*37\b/.test(text) ? 'paragraf-37' : '';
        return `<h3${id ? ` id="${id}"` : ''}>${escapeHtml(text)}</h3>`;
      }
      if (/^##\s+/.test(trimmed)) {
        const text = trimmed.replace(/^##\s+/, '');
        const id = /^4a\b/.test(text) ? '4a' : (/^11\b/.test(text) ? '11' : '');
        return `<h2${id ? ` id="${id}"` : ''}>${escapeHtml(text)}</h2>`;
      }
      if (trimmed === '---' || trimmed === '***') return '<hr />';
      if (/^(?:\s*(?:[-*]|\d+\.)\s+)/m.test(trimmed)) {
        const items = trimmed.split('\n').map((line) => {
          const match = line.match(/^(\s*)(?:[-*]|\d+\.)\s+(.*)$/);
          if (!match) return `<p>${formatInline(line)}</p>`;
          const depth = Math.floor(match[1].length / 2);
          return `<li style="margin-left:${depth * 1.25}rem">${formatInline(match[2])}</li>`;
        }).join('\n');
        return `<ul>${items}</ul>`;
      }
      if (/^\|/.test(trimmed)) {
        const rows = trimmed.split('\n').filter((line) => line.trim() && !/^\|\s*-/.test(line.trim()));
        return rows.map((line) => {
          const cells = line.split('|').map((cell) => cell.trim()).filter(Boolean);
          return `<p>${formatInline(cells.join(' — '))}</p>`;
        }).join('\n');
      }
      return `<p>${formatInline(trimmed).replace(/\n/g, '<br />')}</p>`;
    })
    .join('\n');

  return `<!DOCTYPE html>
<html lang="pl">
<head>
  <style>html.sessly-i18n-pending body{visibility:hidden}</style>
  <script>
    try {
      var lang = localStorage.getItem('sessly_language');
      if (lang === 'en' || lang === 'de') {
        document.documentElement.lang = lang;
        document.documentElement.classList.add('sessly-i18n-pending');
      }
      setTimeout(function () { document.documentElement.classList.remove('sessly-i18n-pending'); }, 2500);
    } catch (e) {}
  </script>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)} | Sessly</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <meta name="robots" content="index,follow" />
  <link rel="canonical" href="${SITE_URL}/${slug}" />
  <meta property="og:type" content="website" />
  <meta property="og:locale" content="pl_PL" />
  <meta property="og:site_name" content="Sessly" />
  <meta property="og:title" content="${escapeHtml(title)} | Sessly" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:url" content="${SITE_URL}/${slug}" />
  <meta property="og:image" content="${escapeHtml(OG_IMAGE)}" />
  <meta name="twitter:card" content="summary" />
  <meta name="twitter:title" content="${escapeHtml(title)} | Sessly" />
  <meta name="twitter:description" content="${escapeHtml(description)}" />
  <meta name="twitter:image" content="${escapeHtml(OG_IMAGE)}" />
  <link rel="icon" href="/favicon.ico" sizes="48x48" />
  <link rel="apple-touch-icon" href="/brand/apple-touch-icon.png" />
  <link rel="preload" href="/marketplace/fonts/manrope-latin-600-normal.woff2" as="font" type="font/woff2" crossorigin />
  <link rel="preload" href="/marketplace/fonts/manrope-latin-ext-600-normal.woff2" as="font" type="font/woff2" crossorigin />
  <link rel="preload" href="/marketplace/fonts/manrope-latin-800-normal.woff2" as="font" type="font/woff2" crossorigin />
  <link rel="preload" href="/marketplace/fonts/manrope-latin-ext-800-normal.woff2" as="font" type="font/woff2" crossorigin />
  <link rel="stylesheet" href="/marketplace/fonts.css" />
  <style>
    body { margin:0; font-family: Manrope, "Segoe UI", system-ui, sans-serif; background:#f7f2ff; color:#1a1030; }
    .wrap { width:min(820px, calc(100% - 2rem)); margin:0 auto; padding:2rem 0 4rem; }
    .wrap a { color:#6d28d9; }
    .back { display:inline-block; margin-bottom:1.5rem; font-weight:700; text-decoration:none; min-height:44px; }
    h1 { font-family: Manrope, "Segoe UI", system-ui, sans-serif; font-size:clamp(1.8rem,4vw,2.4rem); font-weight:800; margin:0 0 1rem; }
    h2, h3 { font-family: Manrope, "Segoe UI", system-ui, sans-serif; margin:2rem 0 0.75rem; font-size:1.35rem; font-weight:800; }
    h3 { font-size:1.12rem; }
    p, li, pre { line-height:1.65; color:#3f3a4c; font-weight:500; }
    .wrap, .wrap p, .wrap li, .wrap a, .wrap pre { overflow-wrap:anywhere; }
    hr { border:0; border-top:1px solid rgba(76,29,149,.16); margin:1.5rem 0; }
    ul { padding-left:1.2rem; }
    .meta { color:#6d28d9; font-weight:700; }
    pre { white-space:pre-wrap; background:#fff; padding:1rem; border-radius:12px; border:1px solid rgba(76,29,149,.12); }
    footer { margin-top:3rem; padding-top:1.25rem; border-top:1px solid rgba(76,29,149,.12); color:#5b5270; font-size:.92rem; }
    .legal-links { display:flex; flex-wrap:wrap; gap:.55rem 1rem; margin-top:.85rem; }
  </style>
</head>
<body>
  <header class="sessly-header" id="sessly-header-root" data-testid="sessly-header">${headerHtml({ pathname: `/${slug}`, user: null, loading: false, unread: 0 })}</header>
  ${sessionBootSnippet}
  <script type="module" src="/marketplace/header.js"></script>
  <div class="wrap">
    <a class="back" href="/">← Sessly</a>
    <h1>${escapeHtml(title)}</h1>
    ${body}
    <footer>
      <div data-sessly-locale-slot data-locale-testid="sessly-locale-footer"></div>
      <a href="/terms" style="color:#8b849c;font-size:12px;font-weight:600;text-decoration:none;">© 2026 Sessly</a>
      <p style="margin:4px 0 0;color:#8b849c;font-size:12px;font-weight:600;line-height:1.45;overflow-wrap:break-word;">${escapeHtml(COMPANY_IMPRINT)}</p>
      <a href="mailto:support@sessly.pl">support@sessly.pl</a>
      <nav class="legal-links" aria-label="Dokumenty">
        <a href="/" data-i18n="footer.home">Strona główna</a>
        <a href="/privacy" data-i18n="footer.privacy">Prywatność</a>
        <a href="/terms" data-i18n="footer.terms">Regulamin</a>
        <a href="/cennik" data-i18n="footer.pricing">Cennik</a>
        <a href="/umowa-powierzenia" data-i18n="footer.dpa">Umowa powierzenia</a>
        <a href="/ranking" data-i18n="footer.ranking">Kolejność wyników</a>
        <a href="/dla-firm" data-i18n="footer.forBusiness">Dla firm</a>
      </nav>
    </footer>
  </div>
</body>
</html>`;
}

function writeLegal(slug, title, description, mdFile, extraFooter = '') {
  const html = inlineChrome(mdToHtmlDocument({
    title,
    description,
    slug,
    markdown: fs.readFileSync(path.join(legalDir, mdFile), 'utf8'),
    extraFooter,
  }));
  // Expo static export may use nested folders; cover both shapes.
  fs.writeFileSync(path.join(dist, `${slug}.html`), html);
  const nested = path.join(dist, slug);
  fs.mkdirSync(nested, { recursive: true });
  fs.writeFileSync(path.join(nested, 'index.html'), html);
}

mustExist(dist, 'expo dist');
mustExist(path.join(landingDir, 'index.html'), 'landing index.html');
mustExist(path.join(landingDir, 'dla-firm.html'), 'dla-firm page');
mustExist(path.join(landingDir, 'home.css'), 'marketplace css');
mustExist(path.join(landingDir, 'home.js'), 'marketplace script');
mustExist(path.join(landingDir, 'catalogPaint.js'), 'catalog repaint helper');
mustExist(path.join(landingDir, 'menu.js'), 'menu script');
mustExist(path.join(landingDir, 'fonts.css'), 'self-hosted fonts');
mustExist(path.join(legalDir, 'polityka-prywatnosci.md'), 'privacy markdown');
mustExist(path.join(legalDir, 'regulamin.md'), 'terms markdown');
mustExist(path.join(legalDir, 'cennik.md'), 'pricing markdown');
mustExist(path.join(legalDir, 'umowa-powierzenia.md'), 'dpa markdown');
mustExist(path.join(landingDir, 'usun-konto.html'), 'account deletion page');

// Keep a copy of the Expo root shell for debugging, then replace with landing.
const expoIndex = path.join(dist, 'index.html');
if (fs.existsSync(expoIndex)) {
  fs.copyFileSync(expoIndex, path.join(dist, 'app-shell.html'));
}
fs.copyFileSync(path.join(landingDir, 'index.html'), expoIndex);

const brandDir = path.join(dist, 'brand');
fs.mkdirSync(brandDir, { recursive: true });
const markSrc = path.join(root, 'assets', 'images', 'sessly-mark.png');
mustExist(markSrc, 'sessly-mark.png');
fs.copyFileSync(markSrc, path.join(brandDir, 'sessly-mark.png'));
const markSvg = path.join(root, 'assets', 'brand', 'sessly-mark.svg');
mustExist(markSvg, 'sessly-mark.svg');
fs.copyFileSync(markSvg, path.join(brandDir, 'sessly-mark.svg'));
const appleTouch = path.join(root, 'assets', 'images', 'apple-touch-icon.png');
mustExist(appleTouch, 'apple-touch-icon.png');
fs.copyFileSync(appleTouch, path.join(brandDir, 'apple-touch-icon.png'));

const faviconOut = path.join(dist, 'favicon.ico');
const faviconSrc = path.join(root, 'assets', 'images', 'favicon.png');
const existingFavicon = fs.existsSync(faviconOut) ? fs.readFileSync(faviconOut) : null;
const exportedIco = existingFavicon
  && existingFavicon.length > 4
  && existingFavicon[0] === 0
  && existingFavicon[1] === 0
  && existingFavicon[2] === 1
  && existingFavicon[3] === 0;
if (!exportedIco && fs.existsSync(faviconSrc)) {
  fs.copyFileSync(faviconSrc, faviconOut);
}

writeLegal(
  'privacy',
  'Polityka prywatności Sessly',
  'Polityka prywatności SESSLY sp. z o.o.',
  'polityka-prywatnosci.md',
);
writeLegal('terms', 'Regulamin serwisu i aplikacji Sessly', 'Regulamin serwisu i aplikacji Sessly', 'regulamin.md');

function publishStaticPage(slug, sourceName) {
  const html = fs.readFileSync(path.join(landingDir, sourceName), 'utf8');
  fs.writeFileSync(path.join(dist, `${slug}.html`), html);
  const nested = path.join(dist, slug);
  fs.mkdirSync(nested, { recursive: true });
  fs.writeFileSync(path.join(nested, 'index.html'), html);
}

publishStaticPage('usun-konto', 'usun-konto.html');
publishStaticPage('delete-account', 'usun-konto.html');

function readTsTemplate(name) {
  const source = fs.readFileSync(path.join(root, 'constants', 'legalVersions.ts'), 'utf8');
  const match = source.match(new RegExp(`export const ${name} = \`([\\s\\S]*?)\`;`));
  if (!match) throw new Error(`Missing legal template ${name}`);
  return match[1];
}

function publishGeneratedPage(slug, title, description, body) {
  const html = inlineChrome(mdToHtmlDocument({
    title,
    description,
    slug,
    markdown: body,
  }));
  fs.writeFileSync(path.join(dist, `${slug}.html`), html);
  const nested = path.join(dist, slug);
  fs.mkdirSync(nested, { recursive: true });
  fs.writeFileSync(path.join(nested, 'index.html'), html);
}

publishGeneratedPage('cennik', 'Cennik Sessly dla Salonów', 'Cennik Sessly dla salonów.', fs.readFileSync(path.join(root, 'docs/legal/cennik.md'), 'utf8'));
publishGeneratedPage('umowa-powierzenia', 'Umowa powierzenia', 'Umowa powierzenia przetwarzania danych Sessly.', fs.readFileSync(path.join(root, 'docs/legal/umowa-powierzenia.md'), 'utf8'));
publishGeneratedPage('ranking', 'Jak działa kolejność wyników', 'Kolejność salonów w Sessly.', readTsTemplate('RANKING_BODY'));

const fontsDir = path.join(landingDir, 'fonts');
const fontsOut = path.join(dist, 'fonts');
if (fs.existsSync(fontsDir)) {
  fs.mkdirSync(fontsOut, { recursive: true });
  for (const file of fs.readdirSync(fontsDir)) {
    fs.copyFileSync(path.join(fontsDir, file), path.join(fontsOut, file));
  }
}
const fontsCss = path.join(landingDir, 'fonts.css');
if (fs.existsSync(fontsCss)) {
  fs.copyFileSync(fontsCss, path.join(dist, 'fonts.css'));
}

function verificationTag() {
  if (!GSC_TOKEN) return '';
  return `\n  <meta name="google-site-verification" content="${escapeHtml(GSC_TOKEN)}" />`;
}

function injectVerification(html) {
  const tag = verificationTag();
  if (!tag || html.includes('name="google-site-verification"')) return html;
  return html.replace(/<\/head>/i, `${tag}\n</head>`);
}

const ROUTE_TITLES = {
  '(tabs)': 'Salony',
  home: 'Umów wizytę',
  login: 'Zaloguj się',
  register: 'Załóż konto',
  'forgot-password': 'Odzyskaj hasło',
  'verify-email': 'Potwierdź e-mail',
  'verify-phone': 'Potwierdź telefon',
  map: 'Mapa',
  favorites: 'Ulubione',
  appointments: 'Wizyty',
  account: 'Konto',
  'account/support': 'Pomoc i kontakt',
  'account/preferences': 'Ustawienia',
  'account/edit-profile': 'Edytuj profil',
  'account/notifications': 'Powiadomienia',
  'account/following': 'Obserwowane',
  'account/legal': 'Dokumenty',
  'account/privacy': 'Prywatność',
  'account/change-password': 'Zmiana hasła',
  'account/delete-account': 'Usuń konto',
  ranking: 'Jak działa kolejność wyników',
  cennik: 'Cennik',
  terms: 'Regulamin',
  privacy: 'Polityka prywatności',
  'umowa-powierzenia': 'Umowa powierzenia',
  'business/subscription': 'Subskrypcja',
  'business/locations': 'Miejsca',
  'business/add-location': 'Nowe miejsce',
  'business/medical-credentials': 'Uprawnienia medyczne',
  'business/schedule': 'Grafik',
  'business/staff': 'Zespół',
  'business/gallery': 'Galeria',
  'business/manage-services': 'Usługi',
  'business/service-form': 'Usługa',
  'business/opening-hours': 'Godziny',
  'business/edit-profile': 'Profil salonu',
  'business/onboarding': 'Start salonu',
  'business/categories': 'Kategorie',
  'business/staff-home': 'Panel pracownika',
  'business/staff-hours': 'Godziny pracownika',
  'business/staff-stats': 'Statystyki',
};

function titleForRoute(key) {
  if (ROUTE_TITLES[key]) return `${ROUTE_TITLES[key]} | Sessly`;
  if (key.startsWith('business/')) return 'Salon | Sessly';
  if (key.startsWith('appointment/')) return 'Wizyta | Sessly';
  if (key.startsWith('category/')) return 'Kategoria | Sessly';
  return '';
}

function stampRouteTitle(html, title) {
  if (!title) return html;
  const tag = `<title>${escapeHtml(title)}</title>`;
  if (/<title>[^<]*<\/title>/i.test(html)) {
    const current = html.match(/<title>([^<]*)<\/title>/i)?.[1] || '';
    if (current.includes('|')) return html;
    return html.replace(/<title>[^<]*<\/title>/i, tag);
  }
  return html.replace(/<\/head>/i, `  ${tag}\n</head>`);
}

function stampExportedTitles(dir, prefix = '') {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('_') || entry.name === 'assets' || entry.name === 'marketplace') continue;
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      stampExportedTitles(full, rel);
      continue;
    }
    if (!entry.name.endsWith('.html') || rel === 'index.html') continue;
    const key = rel.replace(/\/index\.html$/, '').replace(/\.html$/, '');
    const title = titleForRoute(key);
    if (!title) continue;
    fs.writeFileSync(full, stampRouteTitle(fs.readFileSync(full, 'utf8'), title));
  }
}

function copyDynamicShell(fromRelative, toRelative) {
  const from = path.join(dist, fromRelative);
  const to = path.join(dist, toRelative);
  if (!fs.existsSync(from)) return;
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
}
copyDynamicShell('business/[id].html', 'business/profile.html');
copyDynamicShell('category/[slug].html', 'category/profile.html');
stampExportedTitles(dist);

function ensureAppShellMeta(html) {
  if (!/name="sessly-page"/i.test(html)) {
    html = html.replace(/<\/head>/i, '\n  <meta name="sessly-page" content="app-shell" />\n</head>');
  }
  if (!/<title>[^<]*<\/title>/i.test(html)) {
    html = html.replace(/<\/head>/i, '  <title>Sessly</title>\n</head>');
  }
  if (!html.includes('sessly-route-title')) {
    const titles = JSON.stringify(ROUTE_TITLES);
    html = html.replace(/<\/head>/i, `  <script id="sessly-route-title">
  (function () {
    var exact = ${titles};
    var path = location.pathname.replace(/\\/+$/, '') || '/';
    var key = path.replace(/^\\//, '');
    var name = exact[key] || (key.indexOf('business/') === 0 ? 'Salon' : key.indexOf('appointment/') === 0 ? 'Wizyta' : key.indexOf('category/') === 0 ? 'Kategoria' : key ? 'Sessly' : 'Salony');
    document.title = /\\|\\s*Sessly\\s*$/.test(name) ? name : name + ' | Sessly';
  })();
  </script>\n</head>`);
  }
  if (!/name="description"/i.test(html)) {
    const tags = `
  <meta name="description" content="Sessly — platforma rezerwacji wizyt dla salonów beauty i wellness." />
  <meta property="og:site_name" content="Sessly" />
  <meta property="og:type" content="website" />
  <meta property="og:locale" content="pl_PL" />
  <meta property="og:image" content="${escapeHtml(OG_IMAGE)}" />
  <meta name="twitter:card" content="summary" />
  <link rel="icon" href="/favicon.ico" sizes="48x48" />
  <link rel="apple-touch-icon" href="/brand/apple-touch-icon.png" />`;
    html = html.replace(/<\/head>/i, `${tags}\n</head>`);
  }
  return injectVerification(html);
}

function writeText(filePath, contents) {
  fs.writeFileSync(filePath, contents);
  const written = fs.readFileSync(filePath, 'utf8');
  if (written !== contents) {
    throw new Error(`Failed to write ${filePath}`);
  }
}

function normalizeApiUrl(value) {
  const trimmed = String(value || 'https://api.sessly.pl').replace(/\/+$/, '');
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
}

async function fetchJson(url) {
  const response = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!response.ok) {
    throw new Error(`${response.status} ${url}`);
  }
  return response.json();
}

async function fetchPaged(url) {
  const items = [];
  let next = url;
  for (let page = 0; page < 20 && next; page += 1) {
    const data = await fetchJson(next);
    const batch = Array.isArray(data) ? data : data?.results;
    if (Array.isArray(batch)) items.push(...batch);
    next = !Array.isArray(data) && data?.next ? data.next : null;
  }
  return items;
}

async function publicCatalogPaths() {
  const api = normalizeApiUrl(process.env.EXPO_PUBLIC_API_URL);
  const paths = [];
  try {
    const businesses = await fetchPaged(`${api}/businesses/`);
    for (const item of businesses) {
      if (item?.is_active === false) continue;
      const slug = String(item?.slug || '').trim();
      if (SITEMAP_SLUG.test(slug)) paths.push(`/business/${slug}`);
    }
    const categories = await fetchJson(`${api}/businesses/categories/`);
    const list = Array.isArray(categories) ? categories : categories?.results || [];
    for (const item of list) {
      const slug = String(item?.value || item?.slug || '').trim();
      if (slug && slug !== 'all' && !isHiddenCategory(item) && !isHiddenCategory(slug) && SITEMAP_SLUG.test(slug)) {
        paths.push(`/category/${slug}`);
      }
    }
  } catch (error) {
    console.warn(`Sitemap: public catalog unavailable (${error.message}). Static pages only.`);
  }
  return paths;
}

function sitemapXml(paths) {
  const lastmod = new Date().toISOString().slice(0, 10);
  const urls = paths.map((entry) => {
    const loc = `${SITE_URL}${entry.path}`;
    return `  <url><loc>${escapeHtml(loc)}</loc><lastmod>${lastmod}</lastmod><changefreq>${entry.changefreq}</changefreq><priority>${entry.priority}</priority></url>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}

function robotsTxt() {
  const lines = [
    'User-agent: *',
    ...PRIVATE_ROBOTS_PATHS.map((entry) => `Disallow: ${entry}`),
    '',
    `Sitemap: ${SITE_URL}/sitemap.xml`,
    '',
  ];
  return lines.join('\n');
}

await publishMarketplace(dist, landingDir);

const landingHtml = injectVerification(fs.readFileSync(path.join(dist, 'index.html'), 'utf8'));
fs.writeFileSync(path.join(dist, 'index.html'), landingHtml);

for (const relative of [
  'privacy.html',
  'privacy/index.html',
  'terms.html',
  'terms/index.html',
  'usun-konto.html',
  'usun-konto/index.html',
  'delete-account.html',
  'delete-account/index.html',
  'dla-firm.html',
  'dla-firm/index.html',
  'app-shell.html',
]) {
  const filePath = path.join(dist, relative);
  if (!fs.existsSync(filePath)) continue;
  const html = fs.readFileSync(filePath, 'utf8');
  const next = relative === 'app-shell.html' ? ensureAppShellMeta(html) : injectVerification(html);
  fs.writeFileSync(filePath, next);
}

const catalogPaths = await publicCatalogPaths();
const sitemapPaths = [
  { path: '/', changefreq: 'weekly', priority: '1.0' },
  { path: '/dla-firm', changefreq: 'monthly', priority: '0.6' },
  { path: '/privacy', changefreq: 'yearly', priority: '0.3' },
  { path: '/usun-konto', changefreq: 'yearly', priority: '0.3' },
  { path: '/terms', changefreq: 'yearly', priority: '0.3' },
  { path: '/cennik', changefreq: 'yearly', priority: '0.4' },
  { path: '/umowa-powierzenia', changefreq: 'yearly', priority: '0.3' },
  { path: '/ranking', changefreq: 'yearly', priority: '0.4' },
  { path: '/login', changefreq: 'monthly', priority: '0.5' },
  { path: '/register', changefreq: 'monthly', priority: '0.4' },
  ...catalogPaths.map((entry) => ({
    path: entry,
    changefreq: 'weekly',
    priority: entry.startsWith('/business/') ? '0.8' : '0.6',
  })),
];

writeText(path.join(dist, 'robots.txt'), robotsTxt());
writeText(path.join(dist, 'sitemap.xml'), sitemapXml(sitemapPaths));

function walkHtml(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkHtml(full);
    else if (entry.name.endsWith('.html')) {
      const html = fs.readFileSync(full, 'utf8');
      const next = html.replace(/<html\b([^>]*)>/, (tag, attrs) => {
        if (/\slang=/.test(attrs)) return tag.replace(/lang="[^"]*"/, 'lang="pl"');
        return `<html lang="pl"${attrs}>`;
      });
      if (next !== html) fs.writeFileSync(full, next);
    }
  }
}
walkHtml(dist);

console.log(`Prepared web dist: landing, legal, robots.txt, sitemap.xml (${sitemapPaths.length} URLs) at ${SITE_URL}`);
