/** One header for the static pages and the app shell. */
import { applyDomLocale, copy, normalizeCurrency, normalizeLanguage, readWebLocale, writeWebLocale } from './locale.js';

const CLIENT_NAV = [
  { href: '/home', key: 'nav.search' },
  { href: '/map', key: 'nav.map' },
  { href: '/favorites', key: 'nav.favorites' },
  { href: '/appointments', key: 'nav.appointments' },
  { href: '/dla-firm', key: 'nav.forBusiness' },
];

const OWNER_NAV = [
  { href: '/business', key: 'nav.panel' },
  { href: '/business/schedule', key: 'nav.bookings' },
  { href: '/business/manage-services', key: 'nav.services' },
  { href: '/business/staff', key: 'nav.staff' },
  { href: '/business/subscription', key: 'nav.payments' },
];

const STAFF_NAV = [
  { href: '/business/staff-home', key: 'nav.mySchedule' },
  { href: '/business/schedule', key: 'nav.calendar' },
];

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[char]));
}

function pathOf(pathname) {
  const path = String(pathname || '/').split('?')[0].replace(/\/+$/, '');
  return path || '/';
}

function isActive(href, pathname) {
  const path = pathOf(pathname);
  if (href === '/home') return path === '/' || path === '/home';
  if (href === '/business') return path === '/business';
  return path === href || path.startsWith(`${href}/`);
}

export function isTeamUser(user) {
  return Boolean(user) && (user.role === 'business_owner' || user.role === 'staff');
}

export function panelHome(user) {
  if (user?.role === 'staff') return '/business/staff-home';
  if (user?.role === 'business_owner') return '/business';
  return '/home';
}

function navFor(user) {
  if (user?.role === 'staff') return STAFF_NAV;
  if (user?.role === 'business_owner') return OWNER_NAV;
  return CLIENT_NAV;
}

/** Screens that live in the Expo app. Everything else is a static document. */
const SPA_PREFIXES = [
  '/home',
  '/map',
  '/favorites',
  '/appointments',
  '/login',
  '/register',
  '/forgot-password',
  '/verify-email',
  '/account',
  '/business',
  '/category',
  '/appointment',
  '/notifications',
];

export function isSpaPath(href) {
  const path = pathOf(String(href || '/').split('#')[0]);
  return SPA_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}

function linkHtml(href, label, pathname, className) {
  const on = isActive(href, pathname) ? ' sessly-link-on' : '';
  return `<a class="${className}${on}" href="${escapeHtml(href)}">${escapeHtml(label)}</a>`;
}

function text(language, key, vars) {
  return copy(language, key, vars);
}

function localeSwitchHtml(language, currency) {
  const langPressed = (code) => (language === code ? 'true' : 'false');
  const moneyPressed = (code) => (currency === code ? 'true' : 'false');
  const button = (attr, code, label, pressed) => (
    `<button type="button" ${attr}="${code}" aria-pressed="${pressed}">${label}</button>`
  );
  return `<span class="sessly-locale" data-testid="sessly-locale">
    <span class="sessly-locale-group" role="group" aria-label="${escapeHtml(text(language, 'locale.language'))}">
      ${button('data-sessly-lang', 'pl', 'PL', langPressed('pl'))}
      ${button('data-sessly-lang', 'en', 'EN', langPressed('en'))}
      ${button('data-sessly-lang', 'de', 'DE', langPressed('de'))}
    </span>
    <span class="sessly-locale-group" role="group" aria-label="${escapeHtml(text(language, 'locale.currency'))}">
      ${button('data-sessly-currency', 'PLN', 'PLN', moneyPressed('PLN'))}
      ${button('data-sessly-currency', 'EUR', 'EUR', moneyPressed('EUR'))}
    </span>
  </span>`;
}

function authWide(language) {
  return `<span class="sessly-guest"><a class="sessly-btn-secondary" href="/login">${escapeHtml(text(language, 'nav.signIn'))}</a><a class="sessly-cta" href="/register">${escapeHtml(text(language, 'nav.register'))}</a></span>`;
}

function authDrawer(language) {
  return `<div class="sessly-auth sessly-guest">
    <a class="sessly-btn-secondary" href="/login">${escapeHtml(text(language, 'nav.signIn'))}</a>
    <a class="sessly-btn-primary" href="/register">${escapeHtml(text(language, 'nav.register'))}</a>
  </div>`;
}

export function headerHtml(state) {
  const language = normalizeLanguage(state.language) || 'pl';
  const currency = normalizeCurrency(state.currency) || 'PLN';
  const pathname = pathOf(state.pathname);
  const user = state.user && !state.loading ? state.user : null;
  const items = navFor(user);
  const wide = items.map((item) => linkHtml(item.href, text(language, item.key), pathname, 'sessly-link')).join('');
  const drawer = items.map((item) => linkHtml(item.href, text(language, item.key), pathname, 'sessly-drawer-link')).join('');
  const brandHref = user ? panelHome(user) : '/';
  const locale = localeSwitchHtml(language, currency);
  let accountWide = authWide(language);
  let accountDrawer = authDrawer(language);
  if (user) {
      const name = user.first_name || user.username || text(language, 'nav.account');
      const safeName = escapeHtml(name);
      const unread = Number(state.unread) || 0;
      const bell = unread > 0
        ? text(language, 'nav.notificationsCount', { count: unread > 9 ? '9+' : unread })
        : text(language, 'nav.notifications');
      const avatar = user.avatar_url
        ? `<img class="sessly-avatar" src="${escapeHtml(user.avatar_url)}" alt="" />`
        : `<span class="sessly-avatar sessly-avatar-letter">${escapeHtml((name[0] || '?').toUpperCase())}</span>`;
      accountWide = `
        <a class="sessly-link" href="/account/notifications">${escapeHtml(bell)}</a>
        <span class="sessly-account">
          <button type="button" class="sessly-account-btn" data-sessly-account aria-expanded="false" aria-label="${escapeHtml(text(language, 'nav.accountMenu'))}">
            ${avatar}<span class="sessly-account-name">${safeName}</span>
          </button>
          <span class="sessly-account-menu" data-sessly-account-menu hidden>
            ${linkHtml('/account', text(language, 'nav.account'), pathname, 'sessly-menu-link')}
            ${linkHtml('/account/preferences', text(language, 'nav.settings'), pathname, 'sessly-menu-link')}
            ${linkHtml('/account/edit-profile', text(language, 'nav.editProfile'), pathname, 'sessly-menu-link')}
            <button type="button" class="sessly-menu-link sessly-menu-danger" data-sessly-signout>${escapeHtml(text(language, 'nav.signOut'))}</button>
          </span>
        </span>`;
      accountDrawer = `
        <div class="sessly-drawer-account">
          ${linkHtml('/account', text(language, 'nav.account'), pathname, 'sessly-drawer-link')}
          ${linkHtml('/account/notifications', text(language, 'nav.notifications'), pathname, 'sessly-drawer-link')}
          ${linkHtml('/account/preferences', text(language, 'nav.settings'), pathname, 'sessly-drawer-link')}
        </div>
        <div class="sessly-auth">
          <button type="button" class="sessly-btn-secondary sessly-signout" data-sessly-signout>${escapeHtml(text(language, 'nav.signOut'))}</button>
        </div>`;
  }
  return `
    <div class="sessly-frame sessly-header-inner" data-testid="sessly-header-inner">
      <a class="sessly-brand" href="${escapeHtml(brandHref)}" aria-label="${escapeHtml(text(language, 'nav.home'))}">
        <img src="/brand/sessly-mark.png" alt="" width="32" height="32" />
        <span>Sessly</span>
      </a>
      <nav class="sessly-nav" data-testid="sessly-nav-wide" aria-label="${escapeHtml(text(language, 'nav.main'))}">
        ${wide}${accountWide}
      </nav>
      ${locale}
      <button type="button" class="sessly-burger" data-testid="sessly-nav-toggle" aria-expanded="false" aria-label="${escapeHtml(text(language, 'nav.menuOpen'))}">
        <span data-sessly-burger-icon aria-hidden="true">☰</span>
      </button>
    </div>
    <div class="sessly-drawer" data-testid="sessly-nav-drawer" hidden>
      <div class="sessly-frame sessly-drawer-inner">
        ${locale}${drawer}${accountDrawer}
      </div>
    </div>`;
}

/** Hide the baked logged-out buttons before the module replaces the header. */
export const sessionBootSnippet = `<script>
try {
  var token = sessionStorage.getItem('access_token') || localStorage.getItem('access_token') || localStorage.getItem('refresh_token') || sessionStorage.getItem('refresh_token');
  var raw = localStorage.getItem('user') || sessionStorage.getItem('user');
  if (token && raw) document.documentElement.classList.add('sessly-session');
} catch (e) {}
</script>`;

function setScrollLock(open) {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('sessly-menu-open', open);
}

function setMenu(root, open) {
  root.dataset.menuOpen = open ? 'true' : 'false';
  const drawer = root.querySelector('[data-testid="sessly-nav-drawer"]');
  const button = root.querySelector('[data-testid="sessly-nav-toggle"]');
  const icon = root.querySelector('[data-sessly-burger-icon]');
  if (drawer) {
    if (open) drawer.removeAttribute('hidden');
    else drawer.setAttribute('hidden', '');
  }
  if (button) {
    button.setAttribute('aria-expanded', open ? 'true' : 'false');
    const language = normalizeLanguage(root.dataset.language) || readWebLocale().language;
    button.setAttribute('aria-label', open ? text(language, 'nav.menuClose') : text(language, 'nav.menuOpen'));
  }
  if (icon) icon.textContent = open ? '✕' : '☰';
  setScrollLock(open);
}

export function closeSesslyMenu(root) {
  if (!root) {
    setScrollLock(false);
    return;
  }
  setMenu(root, false);
}

export function bindSesslyHeader(root, actions = {}) {
  closeSesslyMenu(root);
  const onClick = (event) => {
    const target = event.target instanceof Element ? event.target : event.target?.parentElement;
    if (!target) return;
    const langButton = target.closest('[data-sessly-lang]');
    const currencyButton = target.closest('[data-sessly-currency]');
    if (langButton || currencyButton) {
      event.preventDefault();
      event.stopPropagation();
      const patch = langButton
        ? { language: langButton.getAttribute('data-sessly-lang') }
        : { currency: currencyButton.getAttribute('data-sessly-currency') };
      if (typeof actions.onLocale === 'function') {
        actions.onLocale(patch);
        return;
      }
      writeWebLocale(patch);
      return;
    }
    if (target.closest('[data-testid="sessly-nav-toggle"]')) {
      event.preventDefault();
      event.stopPropagation();
      const open = root.dataset.menuOpen !== 'true';
      root.dataset.ignoreUntil = String(Date.now() + 400);
      setMenu(root, open);
      return;
    }
    if (Date.now() < Number(root.dataset.ignoreUntil || 0)) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    if (target.closest('[data-sessly-account]')) {
      event.preventDefault();
      event.stopPropagation();
      const menu = root.querySelector('[data-sessly-account-menu]');
      const button = root.querySelector('[data-sessly-account]');
      if (!menu || !button) return;
      const open = menu.hasAttribute('hidden');
      if (open) menu.removeAttribute('hidden');
      else menu.setAttribute('hidden', '');
      button.setAttribute('aria-expanded', open ? 'true' : 'false');
      return;
    }
    if (target.closest('[data-sessly-signout]')) {
      event.preventDefault();
      setMenu(root, false);
      if (typeof actions.onSignOut === 'function') actions.onSignOut();
      return;
    }
    const anchor = target.closest('a');
    if (anchor && typeof actions.onNavigate === 'function') {
      const url = new URL(anchor.href, window.location.origin);
      const modified = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0;
      if (!modified && anchor.target !== '_blank' && url.origin === window.location.origin && isSpaPath(url.pathname)) {
        event.preventDefault();
        setMenu(root, false);
        actions.onNavigate(`${url.pathname}${url.search}${url.hash}`);
        return;
      }
    }
    if (anchor) setMenu(root, false);
  };
  const onKey = (event) => {
    if (event.key === 'Escape' && root.dataset.menuOpen === 'true') setMenu(root, false);
  };
  const onPageShow = () => closeSesslyMenu(root);
  root.addEventListener('click', onClick);
  document.addEventListener('keydown', onKey);
  window.addEventListener('pageshow', onPageShow);
  return () => {
    root.removeEventListener('click', onClick);
    document.removeEventListener('keydown', onKey);
    window.removeEventListener('pageshow', onPageShow);
    closeSesslyMenu(root);
  };
}

function readStoredState() {
  let user = null;
  try {
    const raw = localStorage.getItem('user') || sessionStorage.getItem('user');
    const token = sessionStorage.getItem('access_token')
      || localStorage.getItem('access_token')
      || localStorage.getItem('refresh_token')
      || sessionStorage.getItem('refresh_token');
    if (raw && token) user = JSON.parse(raw);
  } catch {
    user = null;
  }
  if (!user || typeof user !== 'object') user = null;
  return { pathname: location.pathname, user, loading: false, unread: 0 };
}

function headerState() {
  const locale = readWebLocale();
  return { ...readStoredState(), language: locale.language, currency: locale.currency };
}

export function repaintStaticHeader() {
  if (typeof document === 'undefined') return;
  const host = document.getElementById('sessly-header-root');
  if (!host) return;
  const open = host.dataset.menuOpen === 'true';
  const state = headerState();
  host.dataset.language = state.language;
  host.innerHTML = headerHtml(state);
  applyDomLocale(document, state.language);
  if (open) setMenu(host, true);
}

function bootStatic() {
  if (typeof document === 'undefined') return;
  const host = document.getElementById('sessly-header-root');
  if (!host || host.dataset.sesslyMounted === '1') return;
  host.dataset.sesslyMounted = '1';
  host.setAttribute('data-testid', 'sessly-header');
  host.className = 'sessly-header';
  const state = headerState();
  host.dataset.language = state.language;
  host.innerHTML = headerHtml(state);
  applyDomLocale(document, state.language);
  if (!document.getElementById('sessly-catalog')) {
    document.documentElement.classList.remove('sessly-i18n-pending');
  }
  bindSesslyHeader(host, {
    onSignOut() {
      try {
        for (const key of ['user', 'access_token', 'refresh_token']) {
          localStorage.removeItem(key);
          sessionStorage.removeItem(key);
        }
      } catch { /* storage can be blocked */ }
      location.assign('/');
    },
  });
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootStatic);
  else bootStatic();
  window.addEventListener('sessly-locale', repaintStaticHeader);
}
