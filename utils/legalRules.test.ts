import assert from 'node:assert/strict';
import test from 'node:test';
import {
  HEALTH_CONSENT_VERSION,
  NOTES_MAX_LENGTH,
  RANKING_BODY,
  TERMS_VERSION,
  isMedicalCategory,
} from '../constants/legalVersions';
import { PRICING_BODY } from '../constants/legalContent';
import { bookingDisclosure, notesCounter, reviewAuthor } from '../constants/legalUi';

test('medical categories are only doctor and aesthetic', () => {
  assert.equal(isMedicalCategory('doctor'), true);
  assert.equal(isMedicalCategory('aesthetic'), true);
  assert.equal(isMedicalCategory('beauty'), false);
  assert.equal(isMedicalCategory('hairdresser'), false);
});

test('consent versions match the legal API', () => {
  assert.equal(HEALTH_CONSENT_VERSION, 'health_consent_v1');
  assert.equal(TERMS_VERSION, 'terms_v2.0');
});

test('notes counter stops at 200', () => {
  assert.equal(NOTES_MAX_LENGTH, 200);
  assert.equal(notesCounter(0), '0/200');
  assert.equal('x'.repeat(201).length > NOTES_MAX_LENGTH, true);
});

test('ranking omits free slots and reliability', () => {
  assert.equal(/wolne terminy/i.test(RANKING_BODY), false);
  assert.equal(/niezawodno/i.test(RANKING_BODY), false);
  assert.match(RANKING_BODY, /Dopasowanie/);
  assert.match(RANKING_BODY, /Odległość/);
  assert.match(RANKING_BODY, /Oceny i liczba opinii/);
  assert.match(RANKING_BODY, /Kompletność profilu/);
  assert.match(RANKING_BODY, /nie oferuje płatnego wyróżniania/);
  assert.equal(/weryfikacja salonu/i.test(RANKING_BODY), false);
});

test('booking disclosure names the salon, not Sessly as the provider', () => {
  const text = bookingDisclosure({
    salonName: 'CleoMed',
    price: '100 zł',
    duration: '60 min',
    hours: 24,
  });
  assert.match(text, /Usługę świadczy CleoMed/);
  assert.match(text, /a nie z Sessly/);
  assert.match(text, /24 h/);
});

test('review authors follow medical and deleted-account labels', () => {
  assert.equal(reviewAuthor({ medical: true, firstName: 'Anna' }), 'Zweryfikowany pacjent');
  assert.equal(reviewAuthor({ medical: false, firstName: '', username: '' }), 'Użytkownik usunięty');
  assert.equal(reviewAuthor({ medical: false, firstName: 'Anna' }), 'Anna');
});

test('published pricing is the delivered cennik, not a placeholder', () => {
  assert.match(PRICING_BODY, /125,00 zł netto/);
  assert.match(PRICING_BODY, /110,00 zł netto \/ miesiąc/);
  assert.match(PRICING_BODY, /811,80 zł brutto/);
  assert.match(PRICING_BODY, /1461,24 zł brutto/);
  assert.equal(/Tu wstawimy/.test(PRICING_BODY), false);
});
