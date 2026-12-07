/**
 * Builds the public marketplace homepage and /dla-firm from the Expo web dist.
 * Salon cards are real HTML so crawlers see the catalog without running the app.
 */
import fs from 'node:fs';
import { headerHtml, sessionBootSnippet } from '../web-landing/header.js';
import { visibleCategories } from '../utils/categoryVisibility.ts';
import { inlineChrome } from './inline-chrome.mjs';
import path from 'node:path';

const SITE_URL = (process.env.EXPO_PUBLIC_WEB_URL || 'https://sessly.pl').replace(/\/+$/, '');

const TAXONOMY = [
  ['hairdresser', 'Fryzjer'],
  ['doctor', 'Lekarz'],
  ['beauty', 'Uroda i kosmetyka'],
  ['spa', 'SPA i masaż'],
  ['aesthetic', 'Medycyna estetyczna'],
  ['massage', 'Masaż'],
  ['fitness', 'Fitness'],
  ['other', 'Inne'],
];

const ICONS = {
  hairdresser: '<circle cx="6" cy="7" r="2.2"/><circle cx="18" cy="7" r="2.2"/><path d="M8 8.5 16 18M16 8.5 8 18"/>',
  doctor: '<path d="M12 5.5v13M5.5 12h13"/>',
  beauty: '<path d="M12 3.5 13.6 9 19 10.5 13.6 12 12 17.5 10.4 12 5 10.5 10.4 9Z"/>',
  spa: '<path d="M12 3.5c2.2 4 5.2 6.2 5.2 9.4a5.2 5.2 0 0 1-10.4 0C6.8 9.7 9.8 7.5 12 3.5Z"/>',
  aesthetic: '<circle cx="12" cy="12" r="7"/><path d="M12 8.5v7M8.5 12h7"/>',
  massage: '<path d="M4.5 14.5c2.2-3.4 4.2-3.2 6.8-1.2 2.2 1.6 3.8 1.8 6.2-.6M4.5 18.5c2.2-2.6 4.2-2.4 6.8-.8 2.2 1.4 3.8 1.6 6.2-.4"/>',
  fitness: '<path d="M4 9.5v5M7.5 7v10M16.5 7v10M20 9.5v5M7.5 12h9"/>',
  other: '<circle cx="8" cy="8" r="1.3"/><circle cx="12" cy="8" r="1.3"/><circle cx="16" cy="8" r="1.3"/><circle cx="8" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="16" cy="12" r="1.3"/><circle cx="8" cy="16" r="1.3"/><circle cx="12" cy="16" r="1.3"/><circle cx="16" cy="16" r="1.3"/>',
  pin: '<path d="M12 21s6-5.1 6-10a6 6 0 1 0-12 0c0 4.9 6 10 6 10Z"/><circle cx="12" cy="11" r="1.8"/>',
};

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function jsonScript(value) {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

function icon(name) {
  const body = ICONS[name] || ICONS.other;
  return `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
}

function polishCount(count, one, few, many) {
  const n10 = count % 10;
  const n100 = count % 100;
  if (count === 1) return `1 ${one}`;
  if (n10 >= 2 && n10 <= 4 && (n100 < 10 || n100 >= 20)) return `${count} ${few}`;
  return `${count} ${many}`;
}

function safeSlug(value) {
  const slug = String(value || '').trim();
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(slug) ? slug : '';
}

function safeImage(url) {
  return /^https:\/\//i.test(String(url || '')) ? String(url) : '';
}

function normalizeApiUrl(value) {
  const trimmed = String(value || 'https://api.sessly.pl').replace(/\/+$/, '');
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
}

async function fetchJson(url) {
  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`${response.status} ${url}`);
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

const NET_FALLBACK = 125;

function formatPl(amount) {
  const rounded = Math.round(Number(amount) * 100) / 100;
  const digits = Number.isInteger(rounded) ? 0 : 2;
  return rounded.toLocaleString('pl-PL', { minimumFractionDigits: digits, maximumFractionDigits: 2 });
}

function formatPlan(plan) {
  const raw = Number(plan?.monthly_price_amount);
  // Catalog still answers 99 while LOCATION_SUBSCRIPTION_MONTHLY_PRICE moves to 125.
  const net = Number.isFinite(raw) && raw > 0 && raw !== 99 ? raw : NET_FALLBACK;
  const gross = Math.round(Math.round(net * 100) * 123 / 100) / 100;
  const days = Number(plan?.trial_days);
  const trialDays = Number.isFinite(days) && days > 0 ? Math.round(days) : 90;
  return {
    net: formatPl(net),
    gross: formatPl(gross),
    trial: `${trialDays} dni za darmo`,
    trialDays,
  };
}

function toCard(business) {
  const slug = safeSlug(business.slug);
  if (!slug) return null;
  const name = String(business.localized_name || business.name || 'Salon').trim();
  const services = Array.isArray(business.service_names) ? business.service_names.filter(Boolean).slice(0, 40) : [];
  return {
    name,
    slug,
    category: business.category || '',
    category_label: business.category_label || '',
    description: String(business.localized_description || business.description || '').replace(/\s+/g, ' ').trim().slice(0, 180),
    city: business.city || '',
    address: [business.address_line1, business.city].filter(Boolean).join(', '),
    cover: safeImage(business.cover_image || business.logo_url),
    logo: safeImage(business.logo_url),
    services_count: Number(business.services_count) || services.length || 0,
    rating_avg: business.rating_avg,
    rating_count: Number(business.rating_count) || 0,
    services,
    lat: business.latitude == null || business.latitude === '' ? null : Number(business.latitude),
    lng: business.longitude == null || business.longitude === '' ? null : Number(business.longitude),
  };
}

function initial(name) {
  return String(name || 'S').trim().charAt(0).toUpperCase() || 'S';
}

function media(business, eager) {
  const src = business.cover || business.logo;
  const img = src
    ? `<img src="${escapeHtml(src)}" alt="${escapeHtml(business.name)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" onerror="this.remove()">`
    : '';
  return `<span class="ph" aria-hidden="true">${escapeHtml(initial(business.name))}</span>${img}`;
}

function metaLine(business) {
  const parts = [];
  if (business.services_count > 0) {
    parts.push(polishCount(business.services_count, 'usługa', 'usługi', 'usług'));
  }
  const opinions = Number(business.rating_count) || 0;
  if (business.rating_avg != null && opinions > 0) {
    const avg = Number(business.rating_avg).toLocaleString('pl-PL', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    parts.push(`${avg} · ${polishCount(opinions, 'opinia', 'opinie', 'opinii')}`);
  }
  return parts.length ? `<p class="meta">${escapeHtml(parts.join(' · '))}</p>` : '';
}

function addressLine(business) {
  if (!business.address) return '';
  return `<p class="addr">${icon('pin')}<span>${escapeHtml(business.address)}</span></p>`;
}

function featureHtml(list) {
  const cards = list.map((business, index) => `
      <article class="feature">
        <a class="feature-hit" href="/business/${escapeHtml(business.slug)}">
          <span class="feature-media">${media(business, index === 0)}</span>
          <span class="feature-body">
            <p class="kicker">${escapeHtml([business.category_label, business.city].filter(Boolean).join(' · '))}</p>
            <h3>${escapeHtml(business.name)}</h3>
            ${business.description ? `<p class="desc">${escapeHtml(business.description)}</p>` : ''}
            ${addressLine(business)}
            ${metaLine(business)}
            <span class="btn">Umów wizytę</span>
          </span>
        </a>
      </article>`).join('');
  const seen = new Set();
  const chips = [];
  for (const business of list) {
    for (const name of business.services || []) {
      const key = name.toLocaleLowerCase('pl');
      if (seen.has(key)) continue;
      seen.add(key);
      chips.push(name);
      if (chips.length === 8) break;
    }
    if (chips.length === 8) break;
  }
  const chipHtml = chips.length
    ? `<h3 class="chips-title" id="chips-title">Popularne zabiegi</h3>
        <div class="chips" role="group" aria-labelledby="chips-title">
          ${chips.map((name) => `<button type="button" class="chip" data-service="${escapeHtml(name)}" title="${escapeHtml(name)}">${escapeHtml(name)}</button>`).join('')}
        </div>`
    : '';
  return `<div class="feature-list">${cards}${chipHtml}</div>`;
}

function gridHtml(list) {
  return `<div class="grid">${list.map((business) => `
      <a class="card" href="/business/${escapeHtml(business.slug)}">
        <span class="media">${media(business, false)}</span>
        <span class="card-body">
          <p class="kicker">${escapeHtml(business.category_label || 'Salon')}</p>
          <h3>${escapeHtml(business.name)}</h3>
          ${addressLine(business)}
          ${metaLine(business)}
          <span class="cta">Umów wizytę</span>
        </span>
      </a>`).join('')}</div>`;
}

function resultsHtml(list) {
  if (!list.length) {
    return `<div class="empty">
      <img src="/brand/sessly-mark.png" alt="" width="56" height="56">
      <h3>Salony pojawią się tutaj</h3>
      <p>Sessly łączy klientów z salonami beauty i wellness. Pierwsze wizytówki są właśnie dodawane.</p>
      <a class="btn" href="/dla-firm">Prowadzę salon</a>
    </div>`;
  }
  return list.length <= 2 ? featureHtml(list) : gridHtml(list);
}

function categoriesHtml(categories) {
  return visibleCategories(categories).map((category) => {
    const slug = safeSlug(category.value);
    if (!slug) return '';
    return `<a class="cat" href="/category/${escapeHtml(slug)}" data-category="${escapeHtml(slug)}">
      <span class="cat-icon">${icon(slug)}</span>
      <span class="cat-label">${escapeHtml(category.label)}</span>
      ${category.count > 0 ? `<span class="cat-meta" data-count="${category.count}" data-count-kind="salon">${escapeHtml(polishCount(category.count, 'salon', 'salony', 'salonów'))}</span>` : ''}
    </a>`;
  }).join('');
}

function mapHtml(list) {
  const points = list.filter((item) => Number.isFinite(item.lat) && Number.isFinite(item.lng));
  if (!points.length) {
    return `<div class="map-fallback"><p>Żaden salon nie ma jeszcze punktu na mapie.</p><a class="btn" href="/map">Otwórz mapę</a></div>`;
  }
  const names = points.map((item) => `<li>${escapeHtml(item.name)}${item.city ? ` · ${escapeHtml(item.city)}` : ''}</li>`).join('');
  return `<div class="map-card">
    <div class="map-stage">
      <div id="home-map" class="map-frame" role="region" aria-label="Mapa salonów"></div>
      <div class="map-pending">
        <span class="map-pin" aria-hidden="true"></span>
        <ul class="map-names">${names}</ul>
        <a class="btn" href="/map">Otwórz mapę</a>
      </div>
    </div>
    <p class="map-credit">Dane mapy © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a></p>
  </div>`;
}

function itemListJson(list) {
  if (!list.length) return '';
  const data = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Salony na Sessly',
    itemListElement: list.map((business, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      url: `${SITE_URL}/business/${business.slug}`,
      name: business.name,
    })),
  };
  return `<script type="application/ld+json">${jsonScript(data)}</script>`;
}

async function loadCatalog() {
  const api = normalizeApiUrl(process.env.EXPO_PUBLIC_API_URL);
  const emptyPlan = formatPlan(null);
  try {
    const [rawBusinesses, rawCategories, rawPlan] = await Promise.all([
      fetchPaged(`${api}/businesses/`),
      fetchJson(`${api}/businesses/categories/`).catch(() => []),
      fetchJson(`${api}/payments/location-subscriptions/catalog/`).catch(() => null),
    ]);
    const active = rawBusinesses.filter((item) => item && item.is_active !== false);
    await Promise.all(active.slice(0, 24).map(async (business) => {
      const slug = safeSlug(business.slug);
      if (!slug) return;
      try {
        const detail = await fetchJson(`${api}/businesses/${encodeURIComponent(slug)}/`);
        const services = Array.isArray(detail?.services) ? detail.services : detail?.data?.services || [];
        business.service_names = services.map((service) => service?.name).filter(Boolean).slice(0, 40);
      } catch (error) {
        console.warn(`Marketplace: services for ${slug} unavailable (${error.message}).`);
        business.service_names = [];
      }
    }));
    const cards = active.map(toCard).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name, 'pl'));
    const fromApi = Array.isArray(rawCategories) ? rawCategories : rawCategories?.results || [];
    const categories = (fromApi.length ? fromApi : TAXONOMY.map(([value, label]) => ({ value, label, count: 0 })))
      .map((item) => {
        const value = safeSlug(item.value || item.slug);
        if (!value || value === 'all') return null;
        const count = Number.isFinite(Number(item.count))
          ? Number(item.count)
          : cards.filter((business) => business.category === value).length;
        return { value, label: item.label || item.name || value, count };
      })
      .filter(Boolean);
    const listed = visibleCategories(categories);
    const planPayload = rawPlan?.data || rawPlan;
    return {
      api,
      cards,
      categories: listed,
      plan: formatPlan(planPayload),
      paths: [
        ...cards.map((business) => `/business/${business.slug}`),
        ...listed.map((category) => `/category/${category.value}`),
      ],
    };
  } catch (error) {
    console.warn(`Marketplace: public catalog unavailable (${error.message}). Empty state only.`);
    return {
      api: normalizeApiUrl(process.env.EXPO_PUBLIC_API_URL),
      cards: [],
      categories: visibleCategories(TAXONOMY.map(([value, label]) => ({ value, label, count: 0 }))),
      plan: emptyPlan,
      paths: [],
    };
  }
}

function withStaticHeader(html, pathname) {
  const filled = headerHtml({ pathname, user: null, loading: false, unread: 0 });
  const next = html.replace(
    '<div id="sessly-header-root"></div>',
    `<div id="sessly-header-root" class="sessly-header" data-testid="sessly-header">${filled}</div>${sessionBootSnippet}`,
  );
  if (next === html) throw new Error(`Missing header root on ${pathname}`);
  return next;
}

function writePage(dist, slug, html) {
  fs.writeFileSync(path.join(dist, `${slug}.html`), html);
  const nested = path.join(dist, slug);
  fs.mkdirSync(nested, { recursive: true });
  fs.writeFileSync(path.join(nested, 'index.html'), html);
}

export async function publishMarketplace(dist, landingDir) {
  const homeTemplate = fs.readFileSync(path.join(landingDir, 'index.html'), 'utf8');
  const firmTemplate = fs.readFileSync(path.join(landingDir, 'dla-firm.html'), 'utf8');
  const catalog = await loadCatalog();
  const { cards, categories, plan } = catalog;
  const title = cards.length && cards.length <= 2 ? 'Polecane' : 'Salony';
  const count = cards.length
    ? polishCount(cards.length, 'salon', 'salony', 'salonów')
    : 'Katalog w przygotowaniu';
  const biz = `Grafik, rezerwacje online i przypomnienia dla klientów. ${plan.trial}, potem ${plan.net} zł netto / mc za lokalizację (${plan.gross} zł brutto).`;
  let html = homeTemplate
    .replaceAll('@@ITEMLIST@@', itemListJson(cards))
    .replaceAll('@@CATEGORIES@@', categoriesHtml(categories))
    .replaceAll('@@RESULTS_TITLE@@', escapeHtml(title))
    .replaceAll('@@RESULTS_COUNT@@', escapeHtml(count))
    .replaceAll('@@RESULTS@@', resultsHtml(cards))
    .replaceAll('@@MAP@@', mapHtml(cards))
    .replaceAll('@@BIZ_TEXT@@', escapeHtml(biz))
    .replaceAll('@@NET@@', escapeHtml(plan.net))
    .replaceAll('@@GROSS@@', escapeHtml(plan.gross))
    .replaceAll('@@TRIAL_DAYS@@', escapeHtml(String(plan.trialDays || 90)))
    .replaceAll('@@CATALOG@@', jsonScript({
      apiBase: catalog.api,
      businesses: cards,
      categories,
    }));
  if (html.includes('@@')) {
    throw new Error('Homepage template still has unresolved tokens.');
  }
  if (cards.length && !html.includes(escapeHtml(cards[0].name))) {
    throw new Error('Homepage HTML is missing the public salon name.');
  }
  fs.writeFileSync(path.join(dist, 'index.html'), inlineChrome(withStaticHeader(html, '/')));

  let firms = firmTemplate
    .replaceAll('@@NET@@', escapeHtml(plan.net))
    .replaceAll('@@GROSS@@', escapeHtml(plan.gross))
    .replaceAll('@@TRIAL@@', escapeHtml(plan.trial))
    .replaceAll('@@TRIAL_DAYS@@', escapeHtml(String(plan.trialDays || 90)));
  if (firms.includes('@@')) throw new Error('Dla firm template still has unresolved tokens.');
  if (/fonts\.googleapis\.com|99 zł|3 miesiące/.test(`${html}\n${firms}`)) {
    throw new Error('Homepage still references Google fonts, 99 zł, or 3 miesiące.');
  }
  writePage(dist, 'dla-firm', inlineChrome(withStaticHeader(firms, '/dla-firm')));

  const assets = path.join(dist, 'marketplace');
  fs.mkdirSync(assets, { recursive: true });
  fs.copyFileSync(path.join(landingDir, 'home.css'), path.join(assets, 'home.css'));
  fs.copyFileSync(path.join(landingDir, 'home.js'), path.join(assets, 'home.js'));
  fs.copyFileSync(path.join(landingDir, 'catalogPaint.js'), path.join(assets, 'catalogPaint.js'));
  fs.copyFileSync(path.join(landingDir, 'menu.js'), path.join(assets, 'menu.js'));
  fs.copyFileSync(path.join(landingDir, 'header.js'), path.join(assets, 'header.js'));
  fs.copyFileSync(path.join(landingDir, 'locale.js'), path.join(assets, 'locale.js'));
  fs.copyFileSync(path.join(landingDir, 'localePicker.js'), path.join(assets, 'localePicker.js'));
  fs.copyFileSync(path.join(landingDir, 'chrome.css'), path.join(assets, 'chrome.css'));
  fs.copyFileSync(path.join(landingDir, 'fonts.css'), path.join(assets, 'fonts.css'));
  fs.cpSync(path.join(landingDir, 'fonts'), path.join(assets, 'fonts'), { recursive: true });
  const leafletSrc = path.join(landingDir, '..', 'node_modules', 'leaflet', 'dist');
  if (!fs.existsSync(path.join(leafletSrc, 'leaflet.js'))) {
    throw new Error('Leaflet is not installed. Run npm install before the web export.');
  }
  fs.cpSync(leafletSrc, path.join(assets, 'leaflet'), {
    recursive: true,
    filter: (source) => !source.endsWith('.map'),
  });

  console.log(`Marketplace: ${cards.length} salon(s), /dla-firm (${plan.net} zł netto, ${plan.trial}).`);
  return { salonCount: cards.length, paths: catalog.paths };
}
