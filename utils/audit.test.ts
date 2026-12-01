import assert from 'node:assert/strict';
import test from 'node:test';
import { bookedServicesLabel, cartCheckoutLabel } from './cartCopy';
import { formatMoney, formatServicePrice, getServicePrice } from './currency';
import { listPresentation } from './listState';
import { collectPages, pageFromPayload } from './pagination';
import { firmWord, pluralForm, serviceWord } from './plural';
import { missingProductMessage, purchaseOutcome, selectStorePackage } from './purchasePolicy';
import { actionAfterRefresh, storesRefreshInLocalStorage } from './sessionPolicy';
import { isCurrentAvailabilityRequest, parseSlotTimes } from './slots';
import { classifySubscription, grossFromNet, subscriptionPriceLabel } from './subscriptionPrice';
import { appointmentChangeDecision } from './appointmentRules';
import { polishGreeting, warsawDateIso } from './warsawTime';

test('polish plurals follow one / few / many, including teens', () => {
  assert.equal(serviceWord(1), 'usługa');
  assert.equal(serviceWord(2), 'usługi');
  assert.equal(serviceWord(4), 'usługi');
  assert.equal(serviceWord(5), 'usług');
  assert.equal(serviceWord(12), 'usług');
  assert.equal(serviceWord(14), 'usług');
  assert.equal(serviceWord(22), 'usługi');
  assert.equal(serviceWord(32), 'usługi');
  assert.equal(firmWord(1), 'firma');
  assert.equal(firmWord(3), 'firmy');
  assert.equal(firmWord(11), 'firm');
  assert.equal(serviceWord(21), 'usług');
  assert.equal(serviceWord(31), 'usług');
});

test('cart copy uses the accusative and does not collapse every count to one form', () => {
  assert.equal(cartCheckoutLabel({ count: 1, minutes: 30 }), 'Umów 1 usługę · 30 min');
  assert.equal(cartCheckoutLabel({ count: 2, minutes: 90 }), 'Umów 2 usługi · 90 min');
  assert.equal(cartCheckoutLabel({ count: 5, minutes: 40 }), 'Umów 5 usług · 40 min');
  assert.equal(bookedServicesLabel(32), '32 usługi');
  assert.equal(bookedServicesLabel(5), '5 usług');
});

test('warsaw today is not the UTC date around midnight', () => {
  assert.equal(warsawDateIso(new Date('2026-01-15T23:30:00Z')), '2026-01-16');
  assert.equal(warsawDateIso(new Date('2026-07-15T22:30:00Z')), '2026-07-16');
  assert.equal(warsawDateIso(new Date('2026-01-15T10:00:00Z')), '2026-01-15');
  assert.equal(polishGreeting(new Date('2026-06-01T09:30:00Z')), 'Dzień dobry');
  assert.equal(polishGreeting(new Date('2026-06-01T16:30:00Z')), 'Dobry wieczór');
});

test('prices without an amount are individual, and euro is not invented', () => {
  const service = { price_amount: null, price_is_indicative: false };
  assert.equal(formatServicePrice(service, 'PLN'), 'Cena ustalana indywidualnie');
  assert.equal(
    formatServicePrice(service, 'PLN', { individuallyPricedLabel: 'Wyceniane indywidualnie' }),
    'Cena ustalana indywidualnie',
  );
  assert.equal(
    formatServicePrice({ price_is_indicative: true }, 'PLN', { individuallyPricedLabel: 'Wyceniane indywidualnie' }),
    'Wyceniane indywidualnie',
  );
  assert.equal(formatMoney(null), 'Cena ustalana indywidualnie');
  assert.equal(getServicePrice({ price_amount: 100 }, 'EUR'), null);
  assert.equal(formatServicePrice({ price_amount: 100 }, 'EUR'), '100 zł');
  assert.equal(formatServicePrice({ price_amount: 100, price_amount_eur: 25 }, 'EUR'), '25 €');
  assert.equal(formatServicePrice({ price_is_indicative: true }, 'PLN'), 'Cena ustalana indywidualnie');
});

test('search errors are not empty results', () => {
  assert.equal(listPresentation({ loading: false, error: '500', count: 0 }), 'error');
  assert.equal(listPresentation({ loading: false, error: null, count: 0 }), 'empty');
  assert.equal(listPresentation({ loading: true, error: null, count: 0 }), 'loading');
  assert.equal(listPresentation({ loading: false, error: null, count: 2 }), 'ready');
});

test('pagination follows next and availability responses can be ignored when stale', () => {
  const page = pageFromPayload<{ id: number }>({ results: [{ id: 1 }], next: 'https://api.example/p2' });
  assert.deepEqual(page.items, [{ id: 1 }]);
  assert.equal(page.next, 'https://api.example/p2');
  const all = collectPages(async (url, isFirst) => {
    if (isFirst) return { items: [1], next: 'p2' };
    assert.equal(url, 'p2');
    return { items: [2], next: null };
  });
  return all.then((items) => assert.deepEqual(items, [1, 2]));
});

test('stale slot responses are dropped', () => {
  assert.equal(isCurrentAvailabilityRequest(2, 2), true);
  assert.equal(isCurrentAvailabilityRequest(1, 2), false);
  assert.deepEqual(parseSlotTimes(['09:00']), ['09:00']);
  assert.deepEqual(parseSlotTimes([{ time: '10:30' }]), ['10:30']);
});

test('store purchase succeeds only with the named product and an active entitlement', () => {
  const packages = [
    { identifier: '$rc_monthly', productIdentifier: 'other' },
    { identifier: 'custom', productIdentifier: 'sessly_location_monthly' },
  ];
  assert.equal(selectStorePackage(packages, 'missing'), null);
  assert.equal(selectStorePackage(packages, '')?.identifier, undefined);
  assert.equal(selectStorePackage(packages, 'sessly_location_monthly')?.identifier, 'custom');
  assert.equal(selectStorePackage(packages, 'com.sessly.app.location.monthly')?.identifier, 'custom');
  assert.match(missingProductMessage('sessly_location_monthly'), /sessly_location_monthly/);
  assert.equal(purchaseOutcome(true).ok, true);
  assert.equal(purchaseOutcome(false).ok, false);
  assert.equal(purchaseOutcome(false).pending, true);
});

test('subscription price is net 125 and cancelled-in-period is not expired', () => {
  assert.equal(grossFromNet(125), 153.75);
  assert.match(subscriptionPriceLabel(125), /125 zł netto/);
  assert.match(subscriptionPriceLabel(125), /153,75 zł brutto/);
  const cancelled = classifySubscription({
    status: 'cancelled',
    access_allowed: true,
    current_period_end: '2099-01-01T00:00:00Z',
  });
  assert.equal(cancelled.kind, 'cancelled_in_period');
  assert.equal(cancelled.needsPay, false);
  const expired = classifySubscription({ status: 'expired', access_allowed: false });
  assert.equal(expired.needsPay, true);
});

test('refresh failure logs out and remember-me off stays out of localStorage', () => {
  assert.equal(storesRefreshInLocalStorage(false), false);
  assert.equal(storesRefreshInLocalStorage(true), true);
  assert.equal(actionAfterRefresh(false), 'logout');
  assert.equal(actionAfterRefresh(true), 'retry-authorized');
});

test('appointment changes honor can_change', () => {
  assert.equal(appointmentChangeDecision({ status: 'confirmed', can_change: false, change_blocked_reason: 'Za późno' }).allowed, false);
  assert.equal(appointmentChangeDecision({ status: 'cancelled', can_change: true }).allowed, false);
  assert.equal(appointmentChangeDecision({
    status: 'confirmed',
    start: '2099-01-01T10:00:00Z',
  }).allowed, true);
});
