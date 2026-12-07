import assert from 'node:assert/strict';
import test from 'node:test';
import { showMarkAllNotifications } from './notificationList';

test('mark-all stays hidden when the list is empty or every notification is read', () => {
  assert.equal(showMarkAllNotifications([]), false);
  assert.equal(showMarkAllNotifications([{ read_at: '2026-04-01T10:00:00Z' }]), false);
  assert.equal(
    showMarkAllNotifications([
      { read_at: '2026-04-01T10:00:00Z' },
      { read_at: '2026-04-02T10:00:00Z' },
    ]),
    false,
  );
});

test('mark-all shows only when at least one notification is unread', () => {
  assert.equal(showMarkAllNotifications([{}]), true);
  assert.equal(showMarkAllNotifications([{ read_at: null }]), true);
  assert.equal(showMarkAllNotifications([{ read_at: undefined }]), true);
  assert.equal(showMarkAllNotifications([{ read_at: '' }]), true);
  assert.equal(
    showMarkAllNotifications([
      { read_at: '2026-04-01T10:00:00Z' },
      { read_at: null },
    ]),
    true,
  );
});
