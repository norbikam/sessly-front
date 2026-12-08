import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { APP_STORES_LIVE, COMPANY_IMPRINT } from '../constants/companyImprint';
import { PRICING_BODY } from '../constants/legalContent';

const IMPRINT_FILES = [
  'web-landing/index.html',
  'web-landing/dla-firm.html',
  'web-landing/usun-konto.html',
];

test('company imprint carries the published registry values', () => {
  assert.match(COMPANY_IMPRINT, /SESSLY sp\. z o\.o\./);
  assert.match(COMPANY_IMPRINT, /ul\. Wileńska 39 Box 99, 76-200 Słupsk/);
  assert.match(COMPANY_IMPRINT, /KRS\s0001228185/);
  assert.match(COMPANY_IMPRINT, /Sąd Rejonowy Gdańsk-Północ w Gdańsku, VIII Wydział Gospodarczy KRS/);
  assert.match(COMPANY_IMPRINT, /NIP\s8393264130/);
  assert.match(COMPANY_IMPRINT, /REGON\s544267740/);
  assert.match(COMPANY_IMPRINT, /kapitał zakładowy 5\s000,00\szł/);
  assert.equal(APP_STORES_LIVE, false);
});

test('public pages show the imprint and not the company card', () => {
  for (const file of IMPRINT_FILES) {
    const html = fs.readFileSync(file, 'utf8');
    assert.ok(html.includes(COMPANY_IMPRINT), file);
  }
  const firm = fs.readFileSync('web-landing/dla-firm.html', 'utf8');
  assert.equal(firm.includes('O spółce'), false);
  assert.equal(firm.includes('class="company"'), false);
  assert.match(firm, /<\/div>\s*<p class="foot-note">/);
  const home = fs.readFileSync('web-landing/index.html', 'utf8');
  assert.match(home, /<\/div>\s*<p class="foot-note">/);
});

test('marketing pages and the public cennik do not promote app stores', () => {
  const files = [
    'web-landing/index.html',
    'web-landing/dla-firm.html',
    'web-landing/usun-konto.html',
    'docs/legal/cennik.md',
  ];
  for (const file of files) {
    const text = fs.readFileSync(file, 'utf8');
    assert.equal(/App Store|Google Play|sklepach|pobierz aplikacj/i.test(text), false, file);
  }
  assert.equal(/App Store|Google Play|sklepach/i.test(PRICING_BODY), false);
});
