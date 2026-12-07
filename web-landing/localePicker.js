import {
  applyDomLocale,
  copy,
  LOCALE_EVENT,
  localeSummary,
  readWebLocale,
  writeWebLocale,
} from './locale.js';

const GLOBE = `<svg class="sessly-locale-globe" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.4 2.7 3.6 5.7 3.6 9s-1.2 6.3-3.6 9c-2.4-2.7-3.6-5.7-3.6-9s1.2-6.3 3.6-9z"/></svg>`;

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[char]));
}

function optionButton(attr, code, label, pressed) {
  return `<button type="button" class="sessly-locale-option" ${attr}="${code}" aria-pressed="${pressed ? 'true' : 'false'}">${escapeHtml(label)}</button>`;
}

export function localeTriggerHtml(language, currency, options = {}) {
  const testId = options.testId ? ` data-testid="${escapeHtml(options.testId)}"` : '';
  return `<button type="button" class="sessly-locale-trigger" data-sessly-locale-open${testId} aria-haspopup="dialog" aria-label="${escapeHtml(copy(language, 'locale.choose'))}">${GLOBE}<span data-sessly-locale-label>${escapeHtml(localeSummary(language, currency))}</span></button>`;
}

export function localeMenuHtml(language, currency, className) {
  return `<button type="button" class="${escapeHtml(className)}" data-sessly-locale-open aria-haspopup="dialog">${GLOBE}<span data-sessly-locale-label>${escapeHtml(localeSummary(language, currency))}</span></button>`;
}

function dialogHtml(language, currency) {
  const langOn = (code) => language === code;
  const moneyOn = (code) => currency === code;
  return `<div class="sessly-locale-modal" data-sessly-locale-dialog data-testid="sessly-locale-dialog" hidden>
    <button type="button" class="sessly-locale-backdrop" data-sessly-locale-close tabindex="-1" aria-label="${escapeHtml(copy(language, 'locale.close'))}"></button>
    <div class="sessly-locale-card" role="dialog" aria-modal="true" aria-labelledby="sessly-locale-title">
      <div class="sessly-locale-card-head">
        <h2 id="sessly-locale-title" data-i18n="locale.choose">${escapeHtml(copy(language, 'locale.choose'))}</h2>
        <button type="button" class="sessly-locale-close" data-sessly-locale-close data-sessly-locale-close-btn aria-label="${escapeHtml(copy(language, 'locale.close'))}">✕</button>
      </div>
      <p class="sessly-locale-kicker" data-i18n="locale.language">${escapeHtml(copy(language, 'locale.language'))}</p>
      <div class="sessly-locale-options" role="group" aria-label="${escapeHtml(copy(language, 'locale.language'))}">
        ${optionButton('data-sessly-lang', 'pl', 'Polski', langOn('pl'))}
        ${optionButton('data-sessly-lang', 'en', 'English', langOn('en'))}
        ${optionButton('data-sessly-lang', 'de', 'Deutsch', langOn('de'))}
      </div>
      <p class="sessly-locale-kicker" data-i18n="locale.currency">${escapeHtml(copy(language, 'locale.currency'))}</p>
      <div class="sessly-locale-options" role="group" aria-label="${escapeHtml(copy(language, 'locale.currency'))}">
        ${optionButton('data-sessly-currency', 'PLN', 'PLN', moneyOn('PLN'))}
        ${optionButton('data-sessly-currency', 'EUR', 'EUR', moneyOn('EUR'))}
      </div>
    </div>
  </div>`;
}

let applyPatch = (patch) => { writeWebLocale(patch); };
let installed = false;

export function setLocaleActions(actions = {}) {
  if (typeof actions.onLocale === 'function') applyPatch = (patch) => actions.onLocale(patch);
}

function closeMenus() {
  if (typeof document === 'undefined') return;
  document.querySelectorAll('[data-testid="sessly-nav-drawer"]').forEach((drawer) => {
    drawer.setAttribute('hidden', '');
  });
  document.querySelectorAll('[data-sessly-account-menu]').forEach((menu) => {
    menu.setAttribute('hidden', '');
  });
  document.querySelectorAll('[data-sessly-account]').forEach((button) => {
    button.setAttribute('aria-expanded', 'false');
  });
  document.querySelectorAll('[data-testid="sessly-nav-toggle"]').forEach((button) => {
    button.setAttribute('aria-expanded', 'false');
    const icon = button.querySelector('[data-sessly-burger-icon]');
    if (icon) icon.textContent = '☰';
  });
  document.querySelectorAll('.sessly-header').forEach((root) => {
    root.dataset.menuOpen = 'false';
  });
  document.documentElement.classList.remove('sessly-menu-open');
}

function paintLocaleTriggers() {
  if (typeof document === 'undefined') return;
  const { language, currency } = readWebLocale();
  const label = localeSummary(language, currency);
  const choose = copy(language, 'locale.choose');
  document.querySelectorAll('[data-sessly-locale-slot]').forEach((slot) => {
    const testId = slot.getAttribute('data-locale-testid') || 'sessly-locale-footer';
    slot.innerHTML = localeTriggerHtml(language, currency, { testId });
  });
  document.querySelectorAll('[data-sessly-locale-label]').forEach((node) => {
    node.textContent = label;
  });
  document.querySelectorAll('.sessly-locale-trigger[data-sessly-locale-open]').forEach((button) => {
    button.setAttribute('aria-label', choose);
  });
  const dialog = document.querySelector('[data-sessly-locale-dialog]');
  if (!dialog) return;
  applyDomLocale(dialog, language);
  dialog.querySelectorAll('[data-sessly-lang]').forEach((button) => {
    button.setAttribute('aria-pressed', button.getAttribute('data-sessly-lang') === language ? 'true' : 'false');
  });
  dialog.querySelectorAll('[data-sessly-currency]').forEach((button) => {
    button.setAttribute('aria-pressed', button.getAttribute('data-sessly-currency') === currency ? 'true' : 'false');
  });
  dialog.querySelectorAll('[data-sessly-locale-close]').forEach((button) => {
    if (button.getAttribute('aria-label')) button.setAttribute('aria-label', copy(language, 'locale.close'));
  });
}

function ensureDialog() {
  let dialog = document.querySelector('[data-sessly-locale-dialog]');
  if (dialog) return dialog;
  const { language, currency } = readWebLocale();
  const host = document.createElement('div');
  host.innerHTML = dialogHtml(language, currency);
  dialog = host.firstElementChild;
  document.body.appendChild(dialog);
  return dialog;
}

export function openLocalePicker() {
  if (typeof document === 'undefined') return;
  closeMenus();
  const dialog = ensureDialog();
  paintLocaleTriggers();
  dialog.hidden = false;
  const focus = dialog.querySelector('[data-sessly-locale-close-btn]');
  if (focus && typeof focus.focus === 'function') focus.focus();
}

export function closeLocalePicker() {
  if (typeof document === 'undefined') return;
  const dialog = document.querySelector('[data-sessly-locale-dialog]');
  if (dialog) dialog.hidden = true;
}

function onDocumentClick(event) {
  const target = event.target instanceof Element ? event.target : event.target?.parentElement;
  if (!target) return;
  if (target.closest('[data-sessly-locale-open]')) {
    event.preventDefault();
    openLocalePicker();
    return;
  }
  const dialog = target.closest('[data-sessly-locale-dialog]');
  if (!dialog) return;
  if (target.closest('[data-sessly-locale-close]')) {
    event.preventDefault();
    closeLocalePicker();
    return;
  }
  const langButton = target.closest('[data-sessly-lang]');
  const currencyButton = target.closest('[data-sessly-currency]');
  if (!langButton && !currencyButton) return;
  event.preventDefault();
  applyPatch(langButton
    ? { language: langButton.getAttribute('data-sessly-lang') }
    : { currency: currencyButton.getAttribute('data-sessly-currency') });
}

export function installLocalePicker() {
  if (installed || typeof document === 'undefined') return;
  installed = true;
  document.addEventListener('click', onDocumentClick);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeLocalePicker();
  });
  window.addEventListener(LOCALE_EVENT, paintLocaleTriggers);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', paintLocaleTriggers);
  else paintLocaleTriggers();
}
