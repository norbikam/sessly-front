import assert from 'node:assert/strict';
import test from 'node:test';
import { destinationAfterLogin } from './destinationAfterLogin';

test('clients go home and salon accounts go to the panel', () => {
  assert.equal(destinationAfterLogin({ role: 'customer' }, '/home', 'web'), '/home');
  assert.equal(destinationAfterLogin({ role: 'customer' }, null, 'native'), '/(tabs)');
  assert.equal(destinationAfterLogin({ role: 'business_owner' }, '/home', 'web'), '/business');
  assert.equal(destinationAfterLogin({ role: 'business_owner' }, '/(tabs)', 'native'), '/business');
  assert.equal(destinationAfterLogin({ role: 'staff' }, '/home', 'web'), '/business/staff-home');
});

test('an explicit return path is kept for clients and for salon tools', () => {
  assert.equal(
    destinationAfterLogin({ role: 'customer' }, '/business/cleomed', 'web'),
    '/business/cleomed',
  );
  assert.equal(
    destinationAfterLogin({ role: 'business_owner' }, '/business/schedule', 'native'),
    '/business/schedule',
  );
  assert.equal(destinationAfterLogin({ role: 'customer' }, 'https://evil.example', 'web'), '/home');
});
