export type RegisterPayloadInput = {
  username: string;
  email: string;
  password: string;
  password2: string;
  first_name?: string;
  last_name?: string;
  phone?: string;
  phone_number?: string;
  role?: 'customer' | 'business_owner';
  organization_name?: string;
  nip?: string;
  legal_address_line1?: string;
  legal_city?: string;
  legal_postal_code?: string;
  legal_country?: string;
  business?: Record<string, unknown>;
  accept_terms?: boolean;
  terms_version?: string;
  accept_dpa?: boolean;
  dpa_version?: string;
  accept_entrepreneur_declaration?: boolean;
  entrepreneur_declaration_version?: string;
  is_professional_declared?: boolean;
  professional_character_version?: string;
  notify_promotions_push?: boolean;
  promo_push_version?: string;
  notify_promotions_email?: boolean;
  promo_email_version?: string;
  consent_platform?: string;
  consent_app_version?: string;
  discount_code?: string;
};

const OPTIONAL_STRINGS = [
  'first_name',
  'last_name',
  'phone',
  'phone_number',
  'role',
  'organization_name',
  'nip',
  'legal_address_line1',
  'legal_city',
  'legal_postal_code',
  'legal_country',
  'terms_version',
  'dpa_version',
  'entrepreneur_declaration_version',
  'professional_character_version',
  'promo_push_version',
  'promo_email_version',
  'consent_platform',
  'consent_app_version',
] as const;

const OPTIONAL_BOOLEANS = [
  'accept_terms',
  'accept_dpa',
  'accept_entrepreneur_declaration',
  'is_professional_declared',
  'notify_promotions_push',
  'notify_promotions_email',
] as const;

/** Exact JSON body posted to POST /api/users/register/. */
export function buildRegisterPayload(data: RegisterPayloadInput): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    username: data.username.trim(),
    email: data.email.trim(),
    password: data.password,
    password2: data.password2,
  };

  for (const key of OPTIONAL_STRINGS) {
    const value = data[key];
    if (typeof value === 'string' && value.trim()) payload[key] = value.trim();
  }
  for (const key of OPTIONAL_BOOLEANS) {
    if (typeof data[key] === 'boolean') payload[key] = data[key];
  }
  if (data.business) payload.business = data.business;
  if (data.discount_code?.trim()) {
    payload.discount_code = data.discount_code.trim().toUpperCase();
  }
  return payload;
}
