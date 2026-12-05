/** One header for the static pages and the app shell. */
const CLIENT_NAV = [
  { href: '/home', label: 'Szukaj' },
  { href: '/map', label: 'Mapa' },
  { href: '/favorites', label: 'Ulubione' },
  { href: '/appointments', label: 'Wizyty' },
  { href: '/dla-firm', label: 'Dla firm' },
];

const OWNER_NAV = [
  { href: '/business', label: 'Panel salonu' },
  { href: '/business/schedule', label: 'Rezerwacje' },
  { href: '/business/manage-services', label: 'Usługi' },
  { href: '/business/staff', label: 'Personel' },
  { href: '/business/subscription', label: 'Płatności' },
];

const STAFF_NAV = [
  { href: '/business/staff-home', label: 'Mój grafik' },
  { href: '/business/schedule', label: 'Kalendarz' },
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

function authWide() {
  return `<span class="sessly-guest"><a class="sessly-btn-secondary" href="/login">Zaloguj się</a><a class="sessly-cta" href="/register">Załóż konto</a></span>`;
}

function authDrawer() {
  return `<div class="sessly-auth sessly-guest">
    <a class="sessly-btn-secondary" href="/login">Zaloguj się</a>
    <a class="sessly-btn-primary" href="/register">Załóż konto</a>
  </div>`;
}

export function headerHtml(state) {
  const pathname = pathOf(state.pathname);
  const user = state.user && !state.loading ? state.user : null;
  const items = navFor(user);
  const wide = items.map((item) => linkHtml(item.href, item.label, pathname, 'sessly-link')).join('');
  const drawer = items.map((item) => linkHtml(item.href, item.label, pathname, 'sessly-drawer-link')).join('');
  const brandHref = user ? panelHome(user) : '/';
  let accountWide = authWide();
  let accountDrawer = authDrawer();
  if (user) {
      const name = user.first_name || user.username || 'Konto';
      const safeName = escapeHtml(name);
      const unread = Number(state.unread) || 0;
      const bell = unread > 0 ? `Powiadomienia (${unread > 9 ? '9+' : unread})` : 'Powiadomienia';
      const avatar = user.avatar_url
        ? `<img class="sessly-avatar" src="${escapeHtml(user.avatar_url)}" alt="" />`
        : `<span class="sessly-avatar sessly-avatar-letter">${escapeHtml((name[0] || '?').toUpperCase())}</span>`;
      accountWide = `
        <a class="sessly-link" href="/account/notifications">${escapeHtml(bell)}</a>
        <span class="sessly-account">
          <button type="button" class="sessly-account-btn" data-sessly-account aria-expanded="false" aria-label="Menu konta">
            ${avatar}<span class="sessly-account-name">${safeName}</span>
          </button>
          <span class="sessly-account-menu" data-sessly-account-menu hidden>
            ${linkHtml('/account', 'Konto', pathname, 'sessly-menu-link')}
            ${linkHtml('/account/preferences', 'Ustawienia', pathname, 'sessly-menu-link')}
            ${linkHtml('/account/edit-profile', 'Edytuj profil', pathname, 'sessly-menu-link')}
            <button type="button" class="sessly-menu-link sessly-menu-danger" data-sessly-signout>Wyloguj się</button>
          </span>
        </span>`;
      accountDrawer = `
        <div class="sessly-drawer-account">
          ${linkHtml('/account', 'Konto', pathname, 'sessly-drawer-link')}
          ${linkHtml('/account/notifications', 'Powiadomienia', pathname, 'sessly-drawer-link')}
          ${linkHtml('/account/preferences', 'Ustawienia', pathname, 'sessly-drawer-link')}
        </div>
        <div class="sessly-auth">
          <button type="button" class="sessly-btn-secondary sessly-signout" data-sessly-signout>Wyloguj się</button>
        </div>`;
  }
  return `
    <div class="sessly-frame sessly-header-inner" data-testid="sessly-header-inner">
      <a class="sessly-brand" href="${escapeHtml(brandHref)}" aria-label="Sessly, strona główna">
        <img src="/brand/sessly-mark.png" alt="" width="32" height="32" />
        <span>Sessly</span>
      </a>
      <nav class="sessly-nav" data-testid="sessly-nav-wide" aria-label="Główne">
        ${wide}${accountWide}
      </nav>
      <button type="button" class="sessly-burger" data-testid="sessly-nav-toggle" aria-expanded="false" aria-label="Otwórz menu">
        <span data-sessly-burger-icon aria-hidden="true">☰</span>
      </button>
    </div>
    <div class="sessly-drawer" data-testid="sessly-nav-drawer" hidden>
      <div class="sessly-frame sessly-drawer-inner">
        ${drawer}${accountDrawer}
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
    button.setAttribute('aria-label', open ? 'Zamknij menu' : 'Otwórz menu');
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

function bootStatic() {
  if (typeof document === 'undefined') return;
  const host = document.getElementById('sessly-header-root');
  if (!host || host.dataset.sesslyMounted === '1') return;
  host.dataset.sesslyMounted = '1';
  host.setAttribute('data-testid', 'sessly-header');
  host.className = 'sessly-header';
  if (!document.documentElement.lang) document.documentElement.lang = 'pl';
  host.innerHTML = headerHtml(readStoredState());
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
}
