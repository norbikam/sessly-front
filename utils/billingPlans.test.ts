import assert from 'node:assert/strict';
import test from 'node:test';
import {
  equivalentStoreProducts,
  planChangeMessage,
  planCopy,
  plansFromCatalog,
  PUBLISHED_PLANS,
  scheduledPlanMessage,
  storeProductId,
} from './billingPlans';
import { formatApiError } from '../api/errors';
import { discountApplyBody, discountCheckoutBody, discountValidateBody } from './discountQuote';

test('published plans match the location price list', () => {
  const [monthly, semi, annual] = plansFromCatalog(null).map((plan) => planCopy(plan, PUBLISHED_PLANS));
  assert.equal(monthly.monthlyNet, '125,00 zł netto / miesiąc');
  assert.equal(monthly.periodGross, '153,75 zł brutto za miesiąc');
  assert.equal(monthly.savings, null);
  assert.equal(semi.monthlyNet, '110,00 zł netto / miesiąc');
  assert.equal(semi.periodGross, '811,80 zł brutto za 6 miesięcy');
  assert.equal(semi.savings, 'Oszczędzasz 110,70 zł (12%) wobec planu miesięcznego');
  assert.equal(annual.monthlyNet, '99,00 zł netto / miesiąc');
  assert.equal(annual.periodGross, '1461,24 zł brutto za 12 miesięcy');
  assert.equal(annual.savings, 'Oszczędzasz 383,76 zł (20,8%) wobec planu miesięcznego');
});

test('catalog plans replace the published list and a missing plan stays published', () => {
  const plans = plansFromCatalog({
    plans: [{
      id: 'monthly',
      months: 1,
      monthly_net: '125.00',
      monthly_gross: '153.75',
      period_net: '125.00',
      period_gross: '153.75',
      currency: 'PLN',
    }],
  });
  assert.equal(plans[0].period_gross, '153.75');
  assert.equal(plans[1].id, 'semiannual');
  assert.equal(plans[1].period_gross, '811.80');
});

test('an old catalog without plans does not show 99 as the only price', () => {
  const plans = plansFromCatalog({ monthly_price_amount: '99.00' } as never);
  assert.equal(plans[0].monthly_net, '125.00');
  assert.equal(plans.length, 3);
});

test('validate, apply and checkout send the selected plan with the location', () => {
  assert.deepEqual(discountValidateBody('welcome', 'loc-anna', 'annual'), {
    code: 'WELCOME',
    business_id: 'loc-anna',
    plan: 'annual',
  });
  assert.deepEqual(discountApplyBody('welcome', 'loc-anna', 'semiannual'), {
    code: 'WELCOME',
    business_id: 'loc-anna',
    plan: 'semiannual',
  });
  const checkout = discountCheckoutBody('welcome', {
    success_url: 'https://sessly.pl/ok',
    cancel_url: 'https://sessly.pl/cancel',
  }, 'semiannual');
  assert.equal(checkout.plan, 'semiannual');
  assert.equal(checkout.code, 'WELCOME');
  assert.equal(discountCheckoutBody(undefined, {
    success_url: 'https://sessly.pl/ok',
    cancel_url: 'https://sessly.pl/cancel',
  }, 'monthly').plan, 'monthly');
  assert.equal('code' in discountCheckoutBody('', {
    success_url: 'https://sessly.pl/ok',
    cancel_url: 'https://sessly.pl/cancel',
  }, 'monthly'), false);
});

test('a paid location names the date the next plan starts', () => {
  assert.equal(scheduledPlanMessage('annual', '15 czerwca 2027'), 'Od 15 czerwca 2027 obowiązuje plan roczny.');
  assert.equal(planChangeMessage('15 czerwca 2027'), 'Ten plan zacznie obowiązywać od 15 czerwca 2027.');
  assert.equal(storeProductId('semiannual'), 'com.sessly.app.location.semiannual');
  assert.ok(equivalentStoreProducts('com.sessly.app.location.monthly').includes('sessly.location.monthly'));
});

test('a code outside the selected plan keeps the readable refusal', () => {
  const error = { response: { status: 400, data: { detail: 'Ten kod nie obejmuje wybranego planu.' } } };
  assert.equal(formatApiError(error), 'Ten kod nie obejmuje wybranego planu.');
});
