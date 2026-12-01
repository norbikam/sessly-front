import assert from 'node:assert/strict';
import test from 'node:test';
import { buildRegisterPayload } from './registerPayload';

test('customer registration payload keeps terms and separate promo consents', () => {
  const payload = buildRegisterPayload({
    username: 'anna',
    email: 'anna@example.com',
    password: 'Secret123!',
    password2: 'Secret123!',
    role: 'customer',
    accept_terms: true,
    terms_version: 'terms_v2.0',
    notify_promotions_push: true,
    promo_push_version: 'promo_push_v1',
    notify_promotions_email: false,
    consent_platform: 'web',
    consent_app_version: '1.0.0',
  });
  assert.equal(payload.accept_terms, true);
  assert.equal(payload.terms_version, 'terms_v2.0');
  assert.equal(payload.notify_promotions_push, true);
  assert.equal(payload.promo_push_version, 'promo_push_v1');
  assert.equal(payload.notify_promotions_email, false);
  assert.equal(payload.promo_email_version, undefined);
  assert.equal(payload.accept_dpa, undefined);
});

test('salon registration payload keeps consents and an uppercased discount code', () => {
  const payload = buildRegisterPayload({
    username: 'salon',
    email: 'salon@example.com',
    password: 'Secret123!',
    password2: 'Secret123!',
    role: 'business_owner',
    nip: '8393264130',
    accept_terms: true,
    terms_version: 'terms_v2.0',
    accept_dpa: true,
    dpa_version: 'dpa_v1',
    accept_entrepreneur_declaration: true,
    entrepreneur_declaration_version: 'entrepreneur_declaration_v1',
    is_professional_declared: true,
    professional_character_version: 'professional_character_v1',
    discount_code: ' welcome ',
    consent_platform: 'web',
  });
  assert.equal(payload.accept_terms, true);
  assert.equal(payload.terms_version, 'terms_v2.0');
  assert.equal(payload.accept_dpa, true);
  assert.equal(payload.dpa_version, 'dpa_v1');
  assert.equal(payload.accept_entrepreneur_declaration, true);
  assert.equal(payload.entrepreneur_declaration_version, 'entrepreneur_declaration_v1');
  assert.equal(payload.is_professional_declared, true);
  assert.equal(payload.professional_character_version, 'professional_character_v1');
  assert.equal(payload.discount_code, 'WELCOME');
});
