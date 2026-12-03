import assert from 'node:assert/strict';
import test from 'node:test';
import { activeHealthConsents, healthConsentsFromPayload, mustCancelVisits, visitPhone } from './healthConsent';

const backendList = {
  consents: [
    {
      id: '1',
      business_name: 'Przychodnia',
      appointment_start: '2026-12-01T10:00:00Z',
      granted_at: '2026-11-01T08:00:00Z',
      withdrawn_at: null,
      active: true,
    },
    {
      id: '2',
      business_name: 'Stara',
      granted_at: '2025-01-01T08:00:00Z',
      withdrawn_at: '2026-01-01T08:00:00Z',
      active: false,
    },
  ],
  has_active_consent: true,
};

test('health consent list reads the consents key and keeps only active rows', () => {
  const rows = healthConsentsFromPayload(backendList);
  assert.equal(rows.length, 2);
  const active = activeHealthConsents(rows);
  assert.equal(active.length, 1);
  assert.equal(active[0].business_name, 'Przychodnia');
});

test('withdrawal uses phone_number from the business', () => {
  const payload = {
    withdrawn: 1,
    must_cancel_at_business: [
      { id: 'a', start: '2026-12-02T09:00:00Z', business_name: 'Przychodnia', phone_number: '+48 500 000 000' },
    ],
  };
  const visits = mustCancelVisits(payload);
  assert.equal(visitPhone(visits[0]), '+48 500 000 000');
});
