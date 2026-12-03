import assert from 'node:assert/strict';
import test from 'node:test';

import {
  createRefreshGate,
  nextRefreshToken,
  readTokenPair,
  refreshFailureAction,
} from './sessionRefresh';

test('refresh 401 and 400 log the user out; a network miss does not', () => {
  assert.equal(refreshFailureAction(401), 'logout');
  assert.equal(refreshFailureAction(400), 'logout');
  assert.equal(refreshFailureAction(undefined), 'keep-session');
  assert.equal(refreshFailureAction(503), 'keep-session');
});

test('a rotated refresh replaces the one that was just blacklisted', () => {
  assert.equal(nextRefreshToken('old', 'new'), 'new');
  assert.equal(nextRefreshToken('old', '  '), 'old');
  assert.equal(nextRefreshToken('old', undefined), 'old');
  assert.deepEqual(readTokenPair({ access: 'a', refresh: 'r' }), { access: 'a', refresh: 'r' });
  assert.deepEqual(readTokenPair({ data: { access: 'a2', refresh: 'r2' } }), { access: 'a2', refresh: 'r2' });
  assert.equal(readTokenPair({ detail: 'no' }), null);
});

test('parallel refresh callers share one request', async () => {
  const gate = createRefreshGate<string>();
  let calls = 0;
  const task = () => {
    calls += 1;
    return new Promise<string>((resolve) => {
      setTimeout(() => resolve('access'), 20);
    });
  };
  const [first, second] = await Promise.all([gate(task), gate(task)]);
  assert.equal(first, 'access');
  assert.equal(second, 'access');
  assert.equal(calls, 1);
  await gate(task);
  assert.equal(calls, 2);
});
