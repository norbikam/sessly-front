import { Platform } from 'react-native';
import Constants from 'expo-constants';
import apiClient from './client';
import {
  DPA_VERSION,
  ENTREPRENEUR_DECLARATION_VERSION,
  HEALTH_CONSENT_VERSION,
  MEDICAL_CREDENTIALS_VERSION,
  PROFESSIONAL_CHARACTER_VERSION,
  PROMO_EMAIL_VERSION,
  PROMO_PUSH_VERSION,
  TERMS_VERSION,
  type ReportReason,
  type ReportTargetType,
} from '../constants/legalVersions';

export function consentMeta() {
  return {
    consent_platform: Platform.OS === 'ios' || Platform.OS === 'android' || Platform.OS === 'web'
      ? Platform.OS
      : 'web',
    consent_app_version: Constants.expoConfig?.version || '1.0.0',
    health_consent_platform: Platform.OS === 'ios' || Platform.OS === 'android' || Platform.OS === 'web'
      ? Platform.OS
      : 'web',
    health_consent_app_version: Constants.expoConfig?.version || '1.0.0',
  };
}

export type HealthConsentRow = {
  id?: string;
  business_name?: string;
  appointment_start?: string | null;
  granted_at?: string | null;
  withdrawn_at?: string | null;
  active?: boolean;
};

export async function listHealthConsents(): Promise<HealthConsentRow[]> {
  const response = await apiClient.get('/users/me/health-consent/');
  const data = response.data?.data || response.data?.results || response.data;
  return Array.isArray(data) ? data : [];
}

export async function withdrawHealthConsent(cancelUpcoming: boolean): Promise<{
  must_cancel_at_business?: Array<{ id?: string; start?: string; business_name?: string; phone?: string }>;
}> {
  const response = await apiClient.post('/users/me/health-consent/withdraw/', {
    cancel_upcoming: cancelUpcoming,
  });
  return response.data?.data || response.data || {};
}

export function salonRegistrationConsents(input: {
  professional: boolean;
}) {
  const meta = consentMeta();
  return {
    accept_terms: true,
    terms_version: TERMS_VERSION,
    accept_dpa: true,
    dpa_version: DPA_VERSION,
    accept_entrepreneur_declaration: true,
    entrepreneur_declaration_version: ENTREPRENEUR_DECLARATION_VERSION,
    ...(input.professional
      ? {
        is_professional_declared: true,
        professional_character_version: PROFESSIONAL_CHARACTER_VERSION,
      }
      : {}),
    consent_platform: meta.consent_platform,
    consent_app_version: meta.consent_app_version,
  };
}

export function customerPromoConsents(input: { push: boolean; email: boolean }) {
  const meta = consentMeta();
  return {
    notify_promotions_push: input.push,
    notify_promotions_email: input.email,
    ...(input.push ? { promo_push_version: PROMO_PUSH_VERSION } : {}),
    ...(input.email ? { promo_email_version: PROMO_EMAIL_VERSION } : {}),
    consent_platform: meta.consent_platform,
    consent_app_version: meta.consent_app_version,
  };
}

export function healthConsentFields() {
  const meta = consentMeta();
  return {
    health_consent: true as const,
    health_consent_version: HEALTH_CONSENT_VERSION,
    health_consent_platform: meta.health_consent_platform,
    health_consent_app_version: meta.health_consent_app_version,
  };
}

export async function submitMedicalCredentials(businessId: string, body: {
  category: 'doctor' | 'aesthetic';
  medical_entity_type: string;
  medical_entity_type_other?: string;
  rpwdl_book_number: string;
  rpwdl_registry_authority: string;
  medical_declaration: true;
  staff?: Array<{ id: string; profession: string; pwz_number: string }>;
}) {
  const response = await apiClient.post(`/businesses/my-business/${businessId}/medical-credentials/`, {
    ...body,
    medical_declaration_version: MEDICAL_CREDENTIALS_VERSION,
  });
  return response.data;
}

export async function submitContentReport(body: {
  target_type: ReportTargetType;
  target_id: string;
  reason: ReportReason;
  explanation: string;
  reporter_name: string;
  reporter_email: string;
}) {
  const response = await apiClient.post('/businesses/content-reports/', {
    ...body,
    good_faith: true,
  });
  const data = response.data?.data || response.data || {};
  return {
    id: String(data.id || data.number || data.report_id || ''),
    raw: data,
  };
}

export async function submitContact(body: { name: string; email: string; message: string }) {
  const response = await apiClient.post('/users/contact/', body);
  return response.data;
}
