import { catalogNeedsRepaint } from './catalogPaint.js';
import { applyDomLocale, categoryName, copy, countPhrase, finishLocalePaint, readWebLocale, LOCALE_EVENT } from './locale.js';

(function () {
  const root = document.getElementById('sessly-catalog');
  if (!root) return;

  let catalog;
  try {
    catalog = JSON.parse(root.textContent || '{}');
  } catch {
    return;
  }

  catalog.businesses = Array.isArray(catalog.businesses) ? catalog.businesses : [];
  catalog.categories = Array.isArray(catalog.categories) ? catalog.categories : [];

  const form = document.getElementById('search-form');
  const qInput = document.getElementById('q');
  const cityInput = document.getElementById('city');
  const resultsEl = document.getElementById('results');
  const titleEl = document.getElementById('results-title');
  const countEl = document.getElementById('results-count');
  const noteEl = document.getElementById('search-note');
  const mapSlot = document.getElementById('map-slot');
  const state = { q: '', city: '', category: '', near: null };
  const lang = () => readWebLocale().language;
  const t = (key, vars) => copy(lang(), key, vars);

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

  function icon(name) {
    const body = ICONS[name] || ICONS.other;
    return `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  }

  function fold(value) {
    return String(value || '')
      .replace(/[łŁ]/g, 'l')
      .toLocaleLowerCase('pl')
      .normalize('NFD')
      .replace(/\p{M}/gu, '');
  }

  function polishCount(count, one, few, many) {
    const n10 = count % 10;
    const n100 = count % 100;
    if (count === 1) return `1 ${one}`;
    if (n10 >= 2 && n10 <= 4 && (n100 < 10 || n100 >= 20)) return `${count} ${few}`;
    return `${count} ${many}`;
  }

  function safeImage(url) {
    return /^https:\/\//i.test(String(url || '')) ? String(url) : '';
  }

  function initial(name) {
    const letter = String(name || 'S').trim().charAt(0).toUpperCase();
    return letter || 'S';
  }

  function media(business, eager) {
    const src = safeImage(business.cover || business.logo);
    const img = src
      ? `<img src="${escapeHtml(src)}" alt="${escapeHtml(business.name)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" onerror="this.remove()">`
      : '';
    return `<span class="ph" aria-hidden="true">${escapeHtml(initial(business.name))}</span>${img}`;
  }

  function addressLine(business) {
    if (!business.address) return '';
    return `<p class="addr">${icon('pin')}<span>${escapeHtml(business.address)}</span></p>`;
  }

  function metaLine(business) {
    const parts = [];
    const services = Number(business.services_count) || 0;
    if (services > 0) parts.push(countPhrase(lang(), services, 'service'));
    const opinions = Number(business.rating_count) || 0;
    if (business.rating_avg != null && opinions > 0) {
      const avg = Number(business.rating_avg).toLocaleString('pl-PL', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
      parts.push(`${avg} · ${countPhrase(lang(), opinions, 'opinion')}`);
    }
    if (business.distanceKm != null) {
      const km = business.distanceKm;
      parts.push(km < 1 ? `${Math.round(km * 1000)} m` : `${km.toLocaleString('pl-PL', { maximumFractionDigits: km < 10 ? 1 : 0 })} km`);
    }
    return parts.length ? `<p class="meta">${escapeHtml(parts.join(' · '))}</p>` : '';
  }

  function featureHtml(list) {
    const cards = list.map((business, index) => `
      <article class="feature">
        <a class="feature-hit" href="/business/${escapeHtml(business.slug)}">
          <span class="feature-media">${media(business, index === 0)}</span>
          <span class="feature-body">
            <p class="kicker">${escapeHtml([categoryName(lang(), business.category, business.category_label || ''), business.city].filter(Boolean).join(' · '))}</p>
            <h3>${escapeHtml(business.name)}</h3>
            ${business.description ? `<p class="desc">${escapeHtml(business.description)}</p>` : ''}
            ${addressLine(business)}
            ${metaLine(business)}
            <span class="btn">${escapeHtml(t('landing.book'))}</span>
          </span>
        </a>
      </article>`).join('');
    const seen = new Set();
    const chips = [];
    for (const business of list) {
      for (const name of business.services || []) {
        const key = fold(name);
        if (!key || seen.has(key)) continue;
        seen.add(key);
        chips.push(name);
        if (chips.length === 8) break;
      }
      if (chips.length === 8) break;
    }
    const chipHtml = chips.length
      ? `<h3 class="chips-title" id="chips-title">${escapeHtml(t('landing.popular'))}</h3>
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
          <p class="kicker">${escapeHtml(categoryName(lang(), business.category, business.category_label || t('landing.salonFallback')))}</p>
          <h3>${escapeHtml(business.name)}</h3>
          ${addressLine(business)}
          ${metaLine(business)}
          <span class="cta">${escapeHtml(t('landing.book'))}</span>
        </span>
      </a>`).join('')}</div>`;
  }

  function emptyCopy() {
    if (!catalog.businesses.length) {
      return {
        title: t('landing.emptySoonTitle'),
        text: t('landing.emptySoonBody'),
        action: `<a class="btn" href="/dla-firm">${escapeHtml(t('landing.ownSalon'))}</a>`,
      };
    }
    if (state.city && state.category) {
      return {
        title: t('landing.emptyFiltersTitle'),
        text: t('landing.emptyFiltersBody', { category: categoryLabel(state.category), city: state.city }),
      };
    }
    if (state.city) {
      return {
        title: t('landing.emptyCityTitle', { city: state.city }),
        text: t('landing.emptyCityBody'),
      };
    }
    if (state.category) {
      return {
        title: t('landing.emptyCategoryTitle', { category: categoryLabel(state.category) }),
        text: t('landing.emptyCategoryBody'),
      };
    }
    if (state.q) {
      return {
        title: t('landing.emptyQueryTitle', { query: state.q }),
        text: t('landing.emptyQueryBody'),
      };
    }
    return {
      title: t('landing.emptyGenericTitle'),
      text: t('landing.emptyGenericBody'),
    };
  }

  function categoryLabel(value) {
    const match = catalog.categories.find((item) => item.value === value);
    return categoryName(lang(), value, match?.label || value);
  }

  function emptyHtml(fallback) {
    const copy = emptyCopy();
    const clear = catalog.businesses.length
      ? `<button type="button" class="btn" data-clear>${escapeHtml(t('landing.clear'))}</button>`
      : copy.action || '';
    const extra = fallback.length
      ? `<h3 class="fallback-title">${escapeHtml(t('landing.availableNow'))}</h3>${fallback.length <= 2 ? featureHtml(fallback) : gridHtml(fallback)}`
      : '';
    return `<div class="empty">
      <img src="/brand/sessly-mark.png" alt="" width="56" height="56">
      <h3>${escapeHtml(copy.title)}</h3>
      <p>${escapeHtml(copy.text)}</p>
      ${clear}
    </div>${extra}`;
  }

  const PLACE_KEY = 'sessly_user_place';
  // Same windows as utils/userPlace.ts. The timeout must cover the permission prompt.
  const GEO_MAX_AGE_MS = 600000;
  const GEO_PROMPT_TIMEOUT_MS = 120000;
  const GEO_FIX_TIMEOUT_MS = 20000;

  function readPlace() {
    try { return JSON.parse(localStorage.getItem(PLACE_KEY) || 'null'); } catch { return null; }
  }

  function writePlace(value) {
    try { localStorage.setItem(PLACE_KEY, JSON.stringify(value)); } catch { /* private mode */ }
  }

  function forgetStaleDenial() {
    const saved = readPlace();
    if (saved?.status !== 'denied') return;
    try { localStorage.removeItem(PLACE_KEY); } catch { /* private mode */ }
  }

  async function geolocationPermission() {
    try {
      if (!navigator.permissions?.query) return 'prompt';
      const status = await navigator.permissions.query({ name: 'geolocation' });
      if (status.state === 'granted' || status.state === 'denied') return status.state;
    } catch { /* The permission name is unsupported. Treat it as a prompt. */ }
    return 'prompt';
  }

  function applyStoredGrant() {
    const saved = readPlace();
    if (saved?.status !== 'granted' || !Number.isFinite(saved.latitude) || !Number.isFinite(saved.longitude)) return;
    if (state.near && state.near.lat === saved.latitude && state.near.lng === saved.longitude) return;
    state.near = { lat: saved.latitude, lng: saved.longitude };
    paintCities();
    render();
  }

  async function reconcilePlace() {
    const permission = await geolocationPermission();
    // A saved refusal only counts while the browser still reports "denied".
    if (permission === 'prompt' || permission === 'granted') forgetStaleDenial();
    if (permission === 'granted' || permission === 'prompt') applyStoredGrant();
  }

  const cityMenu = document.getElementById('city-menu');
  let cityOptions = [];
  let cityActive = -1;
  let cityOpen = false;
  let cityRequest = 0;
  let popularEndpoint = 'unknown';
  let lastPick = { city: '', at: 0 };

  function rankCities(query) {
    const counts = new Map();
    for (const business of catalog.businesses) {
      const city = String(business.city || '').trim();
      if (!city) continue;
      counts.set(city, (counts.get(city) || 0) + 1);
    }
    const needle = fold(query);
    return [...counts.entries()]
      .map(([city, business_count]) => ({ city, business_count, score: business_count }))
      .filter((item) => !needle || fold(item.city).includes(needle))
      .sort((a, b) => b.score - a.score || a.city.localeCompare(b.city, 'pl'))
      .slice(0, 8);
  }

  function parsePopular(payload) {
    const rows = Array.isArray(payload) ? payload : payload?.results;
    if (!Array.isArray(rows)) return null;
    return rows.map((row) => {
      if (typeof row === 'string') return { city: row.trim(), score: 0 };
      const city = String(row?.city || '').trim();
      if (!city) return null;
      return { city, score: Number(row.score) || 0 };
    }).filter(Boolean).slice(0, 8);
  }

  async function loadCityOptions(query) {
    const fallback = rankCities(query);
    if (popularEndpoint === 'missing' || !catalog.apiBase) return fallback;
    try {
      const params = new URLSearchParams({ q: query.trim(), limit: '8' });
      const response = await fetch(`${catalog.apiBase}/cities/popular/?${params}`, {
        headers: { Accept: 'application/json' },
      });
      if (response.status === 404 || response.status === 405) {
        popularEndpoint = 'missing';
        return fallback;
      }
      if (!response.ok) return fallback;
      const parsed = parsePopular(await response.json());
      if (!parsed) return fallback;
      popularEndpoint = 'ok';
      return parsed;
    } catch {
      return fallback;
    }
  }

  function renderCityMenu() {
    if (!cityMenu || !cityInput) return;
    const visible = cityOpen && cityOptions.length > 0;
    cityMenu.hidden = !visible;
    cityInput.setAttribute('aria-expanded', visible ? 'true' : 'false');
    if (!visible) {
      cityMenu.innerHTML = '';
      cityInput.removeAttribute('aria-activedescendant');
      return;
    }
    cityMenu.innerHTML = cityOptions.map((item, index) => {
      const id = `city-opt-${index}`;
      const selected = index === cityActive;
      return `<li id="${id}" role="option" class="city-option${selected ? ' is-active' : ''}" aria-selected="${selected ? 'true' : 'false'}" data-city="${escapeHtml(item.city)}">${escapeHtml(item.city)}</li>`;
    }).join('');
    if (cityActive >= 0) cityInput.setAttribute('aria-activedescendant', `city-opt-${cityActive}`);
    else cityInput.removeAttribute('aria-activedescendant');
  }

  function closeCityMenu() {
    cityOpen = false;
    cityActive = -1;
    renderCityMenu();
  }

  async function openCityMenu() {
    if (!cityInput) return;
    const query = cityInput.value;
    const ticket = ++cityRequest;
    cityOpen = true;
    cityOptions = rankCities(query);
    cityActive = cityOptions.length ? 0 : -1;
    renderCityMenu();
    const remote = await loadCityOptions(query);
    if (ticket !== cityRequest || !cityOpen) return;
    cityOptions = remote;
    cityActive = cityOptions.length ? Math.min(Math.max(cityActive, 0), cityOptions.length - 1) : -1;
    renderCityMenu();
  }

  function recordCityPick(city) {
    const name = String(city || '').trim();
    if (!name || !catalog.apiBase || popularEndpoint === 'missing') return;
    const now = Date.now();
    if (lastPick.city === name && now - lastPick.at < 800) return;
    lastPick = { city: name, at: now };
    void fetch(`${catalog.apiBase}/cities/popular/`, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ city: name }),
    }).then((response) => {
      if (response.status === 404 || response.status === 405) popularEndpoint = 'missing';
    }).catch(() => {});
  }

  function applySearch(scroll) {
    state.q = qInput.value.trim();
    state.city = cityInput.value.trim();
    state.near = null;
    if (noteEl) noteEl.textContent = '';
    recordCityPick(state.city);
    syncUrl();
    render();
    if (scroll) document.getElementById('wyniki')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function chooseCity(name) {
    if (!cityInput) return;
    cityInput.value = name;
    closeCityMenu();
    applySearch(true);
  }

  function paintCities() {
    if (cityOpen) void openCityMenu();
  }

  cityMenu?.addEventListener('pointerdown', (event) => {
    const option = event.target.closest('[data-city]');
    if (!option) return;
    event.preventDefault();
    chooseCity(option.getAttribute('data-city') || '');
  });
  cityMenu?.addEventListener('mousedown', (event) => {
    const option = event.target.closest('[data-city]');
    if (!option) return;
    event.preventDefault();
  });

  cityInput?.addEventListener('pointerdown', () => { void openCityMenu(); });
  cityInput?.addEventListener('focus', () => { void openCityMenu(); });
  cityInput?.addEventListener('input', () => { void openCityMenu(); });
  cityInput?.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeCityMenu();
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!cityOpen || !cityOptions.length) {
        void openCityMenu();
        return;
      }
      const delta = event.key === 'ArrowDown' ? 1 : -1;
      cityActive = cityActive < 0
        ? (delta > 0 ? 0 : cityOptions.length - 1)
        : (cityActive + delta + cityOptions.length) % cityOptions.length;
      renderCityMenu();
      return;
    }
    if (event.key === 'Enter' && cityOpen && cityActive >= 0 && cityOptions[cityActive]) {
      event.preventDefault();
      chooseCity(cityOptions[cityActive].city);
    }
  });
  document.addEventListener('pointerdown', (event) => {
    if (!cityOpen) return;
    if (event.target.closest && event.target.closest('.city-field')) return;
    closeCityMenu();
  });

  function distanceKm(business) {
    if (!state.near || business.lat == null || business.lng == null) return null;
    const rad = (value) => (value * Math.PI) / 180;
    const dLat = rad(business.lat - state.near.lat);
    const dLng = rad(business.lng - state.near.lng);
    const a = Math.sin(dLat / 2) ** 2
      + Math.cos(rad(state.near.lat)) * Math.cos(rad(business.lat)) * Math.sin(dLng / 2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function matches(business) {
    if (state.category && business.category !== state.category) return false;
    if (state.city) {
      const city = fold(state.city);
      const haystack = fold(`${business.city} ${business.address}`);
      if (!haystack.includes(city)) return false;
    }
    if (state.q) {
      const query = fold(state.q);
      const blob = fold([
        business.name,
        business.description,
        business.city,
        business.address,
        business.category_label,
        ...(business.services || []),
      ].join(' '));
      if (!blob.includes(query)) return false;
    }
    return true;
  }

  function decorate(list) {
    return list
      .map((business) => ({ ...business, distanceKm: distanceKm(business) }))
      .sort((a, b) => {
        if (state.near) {
          if (a.distanceKm == null && b.distanceKm == null) return a.name.localeCompare(b.name, 'pl');
          if (a.distanceKm == null) return 1;
          if (b.distanceKm == null) return -1;
          if (a.distanceKm !== b.distanceKm) return a.distanceKm - b.distanceKm;
        }
        return a.name.localeCompare(b.name, 'pl');
      });
  }

  function filtering() {
    return Boolean(state.q || state.city || state.category || state.near);
  }

  function paintCategories() {
    document.querySelectorAll('[data-category]').forEach((link) => {
      const active = link.getAttribute('data-category') === state.category;
      link.classList.toggle('is-active', active);
      if (active) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
  }

  let mapInstance = null;

  function mapPoints(list) {
    return list.filter((item) => Number.isFinite(Number(item.lat)) && Number.isFinite(Number(item.lng)));
  }

  function staticMap(points) {
    if (!points.length) {
      return `<div class="map-fallback"><p>${escapeHtml(t('landing.noMap'))}</p><a class="btn" href="/map">${escapeHtml(t('landing.openMap'))}</a></div>`;
    }
    const names = points.map((item) => `<li>${escapeHtml(item.name)}${item.city ? ` · ${escapeHtml(item.city)}` : ''}</li>`).join('');
    return `<div class="map-card">
      <div class="map-stage">
        <div id="home-map" class="map-frame" role="region" aria-label="${escapeHtml(t('landing.mapLabel'))}"></div>
        <div class="map-pending">
          <span class="map-pin" aria-hidden="true"></span>
          <ul class="map-names">${names}</ul>
          <a class="btn" href="/map">${escapeHtml(t('landing.openMap'))}</a>
        </div>
      </div>
      <p class="map-credit">Dane mapy © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a></p>
    </div>`;
  }

  function paintMap(list) {
    if (!mapSlot) return;
    const points = mapPoints(list.length ? list : catalog.businesses);
    const signature = `${lang()}|${points.map((item) => `${item.slug}:${item.lat}:${item.lng}`).join('|')}`;
    if (mapSlot.dataset.signature === signature && (mapInstance || typeof L === 'undefined')) return;
    if (mapInstance) {
      mapInstance.remove();
      mapInstance = null;
    }
    mapSlot.dataset.signature = signature;
    mapSlot.innerHTML = staticMap(points);
    const frame = mapSlot.querySelector('#home-map');
    const pending = mapSlot.querySelector('.map-pending');
    if (!frame || !points.length || typeof L === 'undefined') return;
    try {
      const icon = L.icon({
        iconUrl: '/marketplace/leaflet/images/marker-icon.png',
        iconRetinaUrl: '/marketplace/leaflet/images/marker-icon-2x.png',
        shadowUrl: '/marketplace/leaflet/images/marker-shadow.png',
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
        shadowSize: [41, 41],
      });
      mapInstance = L.map(frame, { scrollWheelZoom: false });
      const tiles = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(mapInstance);
      const bounds = [];
      points.forEach((point) => {
        L.marker([Number(point.lat), Number(point.lng)], { icon, alt: point.name })
          .addTo(mapInstance)
          .bindTooltip(escapeHtml(point.name), { permanent: points.length === 1, direction: 'top', offset: [0, -32] });
        bounds.push([Number(point.lat), Number(point.lng)]);
      });
      if (bounds.length === 1) mapInstance.setView(bounds[0], 14);
      else mapInstance.fitBounds(bounds, { padding: [28, 28] });
      const reveal = () => {
        if (pending) pending.classList.add('is-hidden');
        mapInstance.invalidateSize();
      };
      requestAnimationFrame(() => mapInstance.invalidateSize());
      tiles.once('load', reveal);
    } catch {
      if (mapInstance) {
        mapInstance.remove();
        mapInstance = null;
      }
    }
  }

  function render() {
    paintCategories();
    const found = decorate(catalog.businesses.filter(matches));
    const active = filtering();
    if (!found.length) {
      titleEl.textContent = t('landing.salons');
      countEl.textContent = catalog.businesses.length ? t('landing.noResults') : t('landing.catalogPending');
      const fallback = active ? decorate(catalog.businesses) : [];
      resultsEl.innerHTML = emptyHtml(active ? fallback : []);
      paintMap(catalog.businesses);
      return;
    }
    const nearbyOnly = state.near && !state.q && !state.city && !state.category;
    titleEl.textContent = !active ? t('landing.featured') : nearbyOnly ? t('landing.nearest') : t('landing.salons');
    countEl.textContent = countPhrase(lang(), found.length, 'salon');
    resultsEl.innerHTML = found.length <= 2 ? featureHtml(found) : gridHtml(found);
    paintMap(found);
  }

  function syncUrl() {
    const params = new URLSearchParams();
    if (state.q) params.set('usluga', state.q);
    if (state.city) params.set('miasto', state.city);
    if (state.category) params.set('kategoria', state.category);
    const query = params.toString();
    history.replaceState(null, '', query ? `/?${query}` : '/');
  }

  function readUrl() {
    const params = new URLSearchParams(location.search);
    state.q = params.get('usluga') || '';
    state.city = params.get('miasto') || '';
    state.category = params.get('kategoria') || '';
  }

  function paintAccount() {
    const slot = document.getElementById('account-slot');
    if (!slot) return;
    let user = null;
    try {
      const raw = localStorage.getItem('user') || sessionStorage.getItem('user');
      const token = localStorage.getItem('access_token') || sessionStorage.getItem('access_token');
      if (raw && token) user = JSON.parse(raw);
    } catch {
      user = null;
    }
    if (!user || typeof user !== 'object') return;
    const name = user.first_name || user.username || 'Konto';
    slot.innerHTML = `<a class="nav-link" href="/account">${escapeHtml(name)}</a>`;
    document.querySelectorAll('[data-guest]').forEach((element) => { element.hidden = true; });
    document.querySelectorAll('[data-user]').forEach((element) => { element.hidden = false; });
  }

  function picked(item, base, localized, mapKey) {
    const language = lang();
    const map = item && item[mapKey];
    if (map && typeof map === 'object') {
      if (map[language]) return map[language];
      if (language !== 'pl' && map.en) return map.en;
    }
    return (item && (item[localized] || item[base])) || '';
  }

  function normalizeApiBusiness(item, previous) {
    const slug = String(item.slug || '').trim();
    return {
      name: picked(item, 'name', 'localized_name', 'name_i18n') || 'Salon',
      slug,
      category: item.category || '',
      category_label: categoryName(lang(), item.category, item.category_label || ''),
      description: String(picked(item, 'description', 'localized_description', 'description_i18n') || '').replace(/\s+/g, ' ').trim().slice(0, 180),
      city: item.city || '',
      address: [item.address_line1, item.city].filter(Boolean).join(', '),
      cover: safeImage(item.cover_image || item.logo_url || ''),
      logo: safeImage(item.logo_url || ''),
      services_count: Number(item.services_count) || 0,
      rating_avg: item.rating_avg,
      rating_count: Number(item.rating_count) || 0,
      services: previous?.services || [],
      lat: item.latitude == null || item.latitude === '' ? null : Number(item.latitude),
      lng: item.longitude == null || item.longitude === '' ? null : Number(item.longitude),
    };
  }

  async function refreshCatalog() {
    if (!catalog.apiBase) return;
    try {
      const response = await fetch(`${catalog.apiBase}/businesses/`, {
        headers: { Accept: 'application/json', 'Accept-Language': lang() },
      });
      if (!response.ok) return;
      const payload = await response.json();
      const rows = Array.isArray(payload) ? payload : payload.results;
      if (!Array.isArray(rows)) return;
      const previous = new Map(catalog.businesses.map((item) => [item.slug, item]));
      const next = rows
        .filter((item) => item && item.is_active !== false && item.slug)
        .map((item) => normalizeApiBusiness(item, previous.get(item.slug)));
      // The baked card keeps the signed URL from the last deploy. That URL
      // dies after 24 hours, and sooner if the storage key is rotated.
      // The slug list usually stays the same, so compare the painted card
      // and redraw when the photo URL changes.
      const painted = catalog.businesses;
      catalog.businesses = next;
      if (catalogNeedsRepaint(painted, next) || filtering()) render();
      paintCities();
    } catch {
      /* Baked-in catalog stays usable when the API is blocked (for example from localhost). */
    }
  }

  form?.addEventListener('submit', (event) => {
    event.preventDefault();
    closeCityMenu();
    applySearch(true);
  });

  function applyNear(lat, lng) {
    state.near = { lat, lng };
    state.city = '';
    if (cityInput) cityInput.value = '';
    writePlace({ status: 'granted', latitude: lat, longitude: lng });
    paintCities();
    if (noteEl) noteEl.textContent = t('landing.nearSorted');
    syncUrl();
    render();
  }

  document.getElementById('near')?.addEventListener('click', () => {
    if (!navigator.geolocation) {
      if (noteEl) noteEl.textContent = t('landing.geoUnsupported');
      return;
    }
    if (noteEl) noteEl.textContent = t('landing.locationBusy');
    void geolocationPermission().then((permission) => {
      const timeout = permission === 'granted' ? GEO_FIX_TIMEOUT_MS : GEO_PROMPT_TIMEOUT_MS;
      navigator.geolocation.getCurrentPosition((position) => {
        applyNear(position.coords.latitude, position.coords.longitude);
      }, (error) => {
        const denied = error && error.code === 1;
        if (denied) writePlace({ status: 'denied' });
        if (noteEl) {
          noteEl.textContent = denied
            ? t('landing.geoDenied')
            : t('landing.geoFailed');
        }
      }, { enableHighAccuracy: false, timeout, maximumAge: GEO_MAX_AGE_MS });
    });
  });

  document.addEventListener('click', (event) => {
    const category = event.target.closest('[data-category]');
    if (category && document.getElementById('categories')?.contains(category)) {
      event.preventDefault();
      const value = category.getAttribute('data-category') || '';
      state.category = state.category === value ? '' : value;
      syncUrl();
      render();
      document.getElementById('wyniki')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    const service = event.target.closest('[data-service]');
    if (service) {
      event.preventDefault();
      state.q = service.getAttribute('data-service') || '';
      qInput.value = state.q;
      syncUrl();
      render();
      return;
    }
    if (event.target.closest('[data-clear]')) {
      state.q = '';
      state.city = '';
      state.category = '';
      state.near = null;
      qInput.value = '';
      cityInput.value = '';
      if (noteEl) noteEl.textContent = '';
      syncUrl();
      render();
    }
  });

  readUrl();
  paintAccount();
  paintCities();
  if (filtering() || lang() !== 'pl') {
    if (qInput) qInput.value = state.q;
    if (cityInput) cityInput.value = state.city;
    render();
  } else {
    paintCategories();
    paintMap(catalog.businesses);
  }
  applyDomLocale(document, lang());
  finishLocalePaint();
  window.addEventListener(LOCALE_EVENT, () => {
    applyDomLocale(document, lang());
    render();
    void refreshCatalog();
    finishLocalePaint();
  });
  void refreshCatalog();
  void reconcilePlace();
  if (navigator.permissions?.query) {
    navigator.permissions.query({ name: 'geolocation' }).then((status) => {
      const sync = () => { void reconcilePlace(); };
      if (typeof status.addEventListener === 'function') status.addEventListener('change', sync);
      else status.onchange = sync;
    }).catch(() => {});
  }
})();
