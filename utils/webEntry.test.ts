import assert from 'node:assert/strict';
import test from 'node:test';
import { decideWebEntry, normalizeWebPath } from './webEntry';

test('web entry waits for the session before any redirect', () => {
  assert.equal(normalizeWebPath('/favorites/'), '/favorites');
  assert.equal(normalizeWebPath('/'), '/');
  assert.equal(
    decideWebEntry({ isLoading: true, isLoggedIn: false, pathname: '/favorites' }),
    'wait',
  );
  assert.equal(
    decideWebEntry({ isLoading: true, isLoggedIn: false, pathname: '/' }),
    'wait',
  );
  assert.equal(
    decideWebEntry({ isLoading: true, isLoggedIn: true, pathname: '/business/subscription' }),
    'wait',
  );
});

test('inner web routes stay put after the session is known', () => {
  for (const pathname of [
    '/favorites',
    '/appointments',
    '/map',
    '/account',
    '/account/notifications',
    '/account/preferences',
    '/login',
    '/register',
    '/home',
    '/business/cleomed',
    '/business/subscription',
    '/business/schedule',
    '/category/beauty',
    '/appointment/1',
    '/(tabs)',
  ]) {
    assert.equal(
      decideWebEntry({ isLoading: false, isLoggedIn: true, pathname }),
      'stay',
      pathname,
    );
    assert.equal(
      decideWebEntry({ isLoading: false, isLoggedIn: false, pathname }),
      'stay',
      pathname,
    );
  }
});

test('only the site root chooses between the website home and the marketplace', () => {
  assert.equal(
    decideWebEntry({ isLoading: false, isLoggedIn: true, pathname: '/' }),
    'home',
  );
  assert.equal(
    decideWebEntry({ isLoading: false, isLoggedIn: true, pathname: '/index' }),
    'home',
  );
  assert.equal(
    decideWebEntry({ isLoading: false, isLoggedIn: false, pathname: '/' }),
    'marketplace',
  );
});
