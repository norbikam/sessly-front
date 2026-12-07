import assert from 'node:assert/strict';
import test from 'node:test';
import { headerHtml } from '../web-landing/header.js';
import {
  applyDomLocale,
  copy,
  countPhrase,
  readWebLocale,
  resolveLocale,
  writeWebLocale,
} from '../web-landing/locale.js';
import { formatServicePrice } from './currency';
import { localizedName } from './localized';

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => (data.has(key) ? data.get(key) || '' : null),
    setItem: (key: string, value: string) => { data.set(key, value); },
  };
}

test('browser locale round-trips and ignores unknown values', () => {
  const storage = memoryStorage();
  assert.deepEqual(readWebLocale(storage), { language: 'pl', currency: 'PLN' });
  assert.deepEqual(writeWebLocale({ language: 'en', currency: 'EUR' }, storage), { language: 'en', currency: 'EUR' });
  assert.deepEqual(readWebLocale(storage), { language: 'en', currency: 'EUR' });
  writeWebLocale({ language: 'fr', currency: 'USD' }, storage);
  assert.deepEqual(readWebLocale(storage), { language: 'en', currency: 'EUR' });
  writeWebLocale({ language: 'de' }, storage);
  assert.equal(readWebLocale(storage).language, 'de');
  assert.equal(readWebLocale(storage).currency, 'EUR');
});

test('a local change in flight is not replaced by a stale server preference', () => {
  assert.deepEqual(resolveLocale({
    localLanguage: 'en',
    localCurrency: 'EUR',
    serverLanguage: 'pl',
    serverCurrency: 'PLN',
    pending: true,
  }), { language: 'en', currency: 'EUR' });
  assert.deepEqual(resolveLocale({
    localLanguage: 'pl',
    localCurrency: 'PLN',
    serverLanguage: 'de',
    serverCurrency: 'EUR',
    pending: false,
  }), { language: 'de', currency: 'EUR' });
  assert.deepEqual(resolveLocale({
    localLanguage: 'en',
    localCurrency: 'EUR',
    pending: false,
  }), { language: 'en', currency: 'EUR' });
});

test('header and static copy re-render for the selected language', () => {
  const polish = headerHtml({ pathname: '/', user: null });
  const english = headerHtml({ pathname: '/', user: null, language: 'en', currency: 'EUR' });
  assert.match(polish, /Szukaj/);
  assert.match(polish, /Zaloguj się/);
  assert.doesNotMatch(english, /Szukaj/);
  assert.match(english, /Search/);
  assert.match(english, /Sign in/);
  assert.doesNotMatch(english, /data-sessly-lang/);
  assert.doesNotMatch(english, /sessly-locale-group/);
  assert.match(english, /data-sessly-locale-open/);
  assert.match(english, /English · EUR/);
  assert.match(polish, /Polski · PLN/);
  const signedIn = headerHtml({
    pathname: '/home',
    user: { first_name: 'Ada', role: 'customer' },
    language: 'en',
    currency: 'EUR',
  });
  assert.match(signedIn, /sessly-account-menu[\s\S]*data-sessly-locale-open/);
  assert.doesNotMatch(signedIn, /data-sessly-lang/);
  assert.equal(copy('de', 'nav.search'), 'Suchen');
  assert.equal(copy('en', 'landing.heroTitle'), 'Book a visit');

  const title = { getAttribute: (name: string) => (name === 'data-i18n' ? 'landing.heroTitle' : null), textContent: 'Umów wizytę' };
  const root = {
    querySelectorAll(selector: string) {
      if (selector === '[data-i18n]') return [title];
      return [];
    },
  };
  applyDomLocale(root, 'en');
  assert.equal(title.textContent, 'Book a visit');
  assert.equal(countPhrase('en', 1, 'salon'), '1 salon');
  assert.equal(countPhrase('en', 3, 'salon'), '3 salons');
  assert.equal(countPhrase('pl', 2, 'salon'), '2 salony');
});

test('option prices follow the selected currency and do not invent a missing euro amount', () => {
  const service = {
    options: [
      { is_active: true, price_amount: '495.00', price_amount_eur: '115.00' },
      { is_active: true, price_amount: '1550.00', price_amount_eur: '360.00' },
    ],
  };
  assert.equal(formatServicePrice(service, 'PLN'), 'od 495 zł');
  assert.equal(formatServicePrice(service, 'EUR'), 'od 115 €');
  assert.equal(formatServicePrice(service, 'EUR', { fromLabel: 'from' }), 'from 115 €');
  assert.equal(formatServicePrice({
    options: [{ is_active: true, price_amount: 80, price_amount_eur: null }],
  }, 'EUR'), 'od 80 zł');
});

test('a service name switches language from its dictionary without waiting for another fetch', () => {
  const service = {
    name: 'Laserpikosekundowy - przebarwienia',
    localized_name: 'Laserpikosekundowy - przebarwienia',
    name_i18n: { pl: 'Laserpikosekundowy - przebarwienia', en: 'hyper-pigmentation', de: 'Entfernt Verfärbungen' },
  };
  assert.equal(localizedName(service, 'pl'), 'Laserpikosekundowy - przebarwienia');
  assert.equal(localizedName(service, 'en'), 'hyper-pigmentation');
  assert.equal(localizedName(service, 'de'), 'Entfernt Verfärbungen');
  assert.equal(localizedName({ name: 'CleoMed', localized_name: 'CleoMed', name_i18n: {} }, 'en'), 'CleoMed');
});
