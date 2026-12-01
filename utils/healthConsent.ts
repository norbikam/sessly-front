export type HealthConsentRow = {
  id?: string;
  business_name?: string;
  appointment_start?: string | null;
  granted_at?: string | null;
  withdrawn_at?: string | null;
  active?: boolean;
};

export type MustCancelVisit = {
  id?: string;
  start?: string;
  business_name?: string;
  phone_number?: string;
};

type ConsentPayload = {
  consents?: HealthConsentRow[];
  data?: { consents?: HealthConsentRow[] } | HealthConsentRow[];
  results?: HealthConsentRow[];
};

/** Backend list is `{ consents: [...] }`, not a bare array. */
export function healthConsentsFromPayload(payload: unknown): HealthConsentRow[] {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== 'object') return [];
  const body = payload as ConsentPayload;
  if (Array.isArray(body.consents)) return body.consents;
  if (Array.isArray(body.results)) return body.results;
  if (Array.isArray(body.data)) return body.data;
  if (body.data && typeof body.data === 'object' && Array.isArray(body.data.consents)) {
    return body.data.consents;
  }
  return [];
}

export function activeHealthConsents(rows: HealthConsentRow[]): HealthConsentRow[] {
  return rows.filter((row) => row.active === true && !row.withdrawn_at);
}

export function mustCancelVisits(payload: unknown): MustCancelVisit[] {
  if (!payload || typeof payload !== 'object') return [];
  const body = payload as { must_cancel_at_business?: MustCancelVisit[]; data?: { must_cancel_at_business?: MustCancelVisit[] } };
  return body.must_cancel_at_business || body.data?.must_cancel_at_business || [];
}

export function visitPhone(visit: MustCancelVisit): string {
  return visit.phone_number || '';
}
