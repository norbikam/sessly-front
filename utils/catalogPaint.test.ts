import assert from 'node:assert/strict';
import test from 'node:test';
import { catalogNeedsRepaint } from '../web-landing/catalogPaint.js';

const cleomed = {
  slug: 'cleomed',
  cover: 'https://cdn.example/cover.webp?sig=old',
  logo: 'https://cdn.example/logo.webp?sig=old',
  name: 'CleoMed',
  city: 'Słupsk',
  services_count: 32,
};

test('repaints when a signed photo URL changes and the slug does not', () => {
  const next = { ...cleomed, cover: 'https://cdn.example/cover.webp?sig=new' };
  assert.equal(catalogNeedsRepaint([cleomed], [next]), true);
});

test('repaints when only the logo signature rotates', () => {
  const next = { ...cleomed, logo: 'https://cdn.example/logo.webp?sig=new' };
  assert.equal(catalogNeedsRepaint([cleomed], [next]), true);
});

test('does not repaint when the painted card is unchanged', () => {
  assert.equal(catalogNeedsRepaint([cleomed], [{ ...cleomed }]), false);
});

test('does not repaint a salon that still has no photo', () => {
  const bare = { slug: 'bez-zdjecia', cover: '', logo: '', name: 'Bez Zdjecia' };
  assert.equal(catalogNeedsRepaint([bare], [{ ...bare }]), false);
});

test('repaints when a salon is added', () => {
  assert.equal(catalogNeedsRepaint([cleomed], [cleomed, { slug: 'nowy', name: 'Nowy' }]), true);
});
