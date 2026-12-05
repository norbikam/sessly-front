import assert from 'node:assert/strict';
import test from 'node:test';
import { pluralCategory, pluralForm, SERVICE_FORMS } from './plural';

const expected: Record<number, string> = {
  0: 'many',
  1: 'one',
  2: 'few',
  4: 'few',
  5: 'many',
  11: 'many',
  12: 'many',
  14: 'many',
  21: 'many',
  22: 'few',
  25: 'many',
  101: 'many',
  102: 'few',
  112: 'many',
};

test('Polish plurals do not use Intl.PluralRules', () => {
  for (const [raw, category] of Object.entries(expected)) {
    const count = Number(raw);
    assert.equal(pluralCategory(count, 'pl'), category, String(count));
  }
  assert.equal(pluralForm(1, SERVICE_FORMS), 'usługa');
  assert.equal(pluralForm(2, SERVICE_FORMS), 'usługi');
  assert.equal(pluralForm(5, SERVICE_FORMS), 'usług');
  assert.equal(pluralForm(22, SERVICE_FORMS), 'usługi');
  assert.equal(pluralForm(12, SERVICE_FORMS), 'usług');
});

test('English falls back to one or other', () => {
  assert.equal(pluralCategory(1, 'en'), 'one');
  assert.equal(pluralCategory(2, 'en'), 'other');
  assert.equal(pluralForm(2, SERVICE_FORMS, 'en'), 'usług');
});
