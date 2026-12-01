import assert from 'node:assert/strict';
import test from 'node:test';
import {
  catalogPriceLabel,
  discountApplyBody,
  discountCheckoutBody,
  discountPresentation,
  discountValidateBody,
  showsDiscountEntry,
  type DiscountQuote,
} from './discountQuote';

const quote = {
  code: 'WELCOME',
  type: 'percent',
  value: '20.00',
  months: 3,
  forever: false,
  regular: { net: '125.00', vat: '28.75', gross: '153.75', currency: 'PLN' },
  discounted: { net: '100.00', vat: '23.00', gross: '123.00', currency: 'PLN' },
  after_discount: { net: '125.00', vat: '28.75', gross: '153.75', currency: 'PLN' },
} satisfies DiscountQuote;

test('catalog price uses net, vat and gross from the API', () => {
  const label = catalogPriceLabel({
    monthly_price_amount: '125.00',
    monthly_price_vat: '28.75',
    monthly_price_gross: '153.75',
    currency: 'PLN',
  });
  assert.equal(label, '125,00 zł netto, VAT 28,75 zł, 153,75 zł brutto / mc');
  assert.equal(catalogPriceLabel({ monthly_price_amount: '125.00' }), '125,00 zł netto / mc');
  assert.equal(catalogPriceLabel(null), null);
});

test('limited discount shows the later regular price', () => {
  const view = discountPresentation(quote);
  assert.match(view.now, /100,00 zł netto/);
  assert.match(view.now, /123,00 zł brutto/);
  assert.equal(view.duration, 'Obowiązuje przez 3 mies.');
  assert.match(view.after || '', /125,00 zł netto/);
  assert.match(view.after || '', /153,75 zł brutto/);
});

test('forever discount does not invent a price after the promotion', () => {
  const view = discountPresentation({ ...quote, forever: true, months: null, after_discount: null });
  assert.equal(view.duration, 'Cena promocyjna zostaje.');
  assert.equal(view.after, null);
});

test('subscription validate and checkout send an uppercased code', () => {
  assert.deepEqual(discountValidateBody(' welcome ', 'loc-1'), { code: 'WELCOME', business_id: 'loc-1' });
  assert.deepEqual(discountApplyBody('welcome', 'loc-1'), { code: 'WELCOME', business_id: 'loc-1' });
  const checkout = discountCheckoutBody('welcome', {
    success_url: 'https://sessly.pl/business/subscription?checkout=success',
    cancel_url: 'https://sessly.pl/business/subscription?checkout=cancel',
  });
  assert.equal(checkout.code, 'WELCOME');
  assert.match(checkout.success_url, /checkout=success/);
});

test('complimentary locations hide the code and paywall entry', () => {
  assert.equal(showsDiscountEntry('complimentary'), false);
  assert.equal(showsDiscountEntry('standard'), true);
  assert.equal(showsDiscountEntry(undefined), true);
});
