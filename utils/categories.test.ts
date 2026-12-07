import assert from 'node:assert/strict';
import test from 'node:test';
import { HIDDEN_CATEGORIES, isHiddenCategory, visibleCategories } from './categories';

test('Lekarz is hidden by key or slug, and a label alone does not hide another category', () => {
  assert.deepEqual(HIDDEN_CATEGORIES, ['doctor', 'lekarz']);
  assert.equal(isHiddenCategory('doctor'), true);
  assert.equal(isHiddenCategory('lekarz'), true);
  assert.equal(isHiddenCategory('Lekarz'), true);
  assert.equal(isHiddenCategory({ value: 'beauty', label: 'Lekarz', name: 'Lekarz' }), false);
  assert.equal(isHiddenCategory({ value: 'doctor', slug: 'doctor', label: 'Lekarz', name: 'Lekarz' }), true);
  assert.equal(isHiddenCategory({ slug: 'lekarz', label: 'Lekarz' }), true);
  assert.equal(isHiddenCategory({ key: 'doctor' }), true);
  assert.equal(isHiddenCategory({ value: 'beauty', slug: 'beauty', label: 'Uroda i kosmetyka' }), false);
  assert.equal(isHiddenCategory('hairdresser'), false);
});

test('visibleCategories drops hidden entries and keeps the rest in order', () => {
  const listed = visibleCategories([
    { value: 'hairdresser', slug: 'hairdresser', label: 'Fryzjer' },
    { value: 'doctor', slug: 'doctor', label: 'Lekarz' },
    { value: 'beauty', slug: 'beauty', label: 'Uroda i kosmetyka' },
    { value: 'spa', slug: 'spa', label: 'SPA i masaż' },
  ]);
  assert.deepEqual(listed.map((item) => item.value), ['hairdresser', 'beauty', 'spa']);
  assert.deepEqual(visibleCategories(null), []);
  assert.deepEqual(visibleCategories([]), []);
});
