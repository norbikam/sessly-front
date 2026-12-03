import { Platform } from 'react-native';
import * as Linking from 'expo-linking';

import { WEB_BASE_URL } from '../constants/config';
import apiClient from './client';
import { type BillingPlanId } from '../utils/billingPlans';
import { discountApplyBody, discountCheckoutBody, discountValidateBody, isDiscountQuote, type DiscountQuote } from '../utils/discountQuote';

export interface Payment {
  id: string;
  appointment_id: string;
  kind: 'deposit' | 'full';
  status: 'pending' | 'paid' | 'failed' | 'cancelled' | 'refunded';
  provider: 'console' | 'stripe';
  amount: string | number;
  currency: string;
  checkout_url?: string;
  paid_at?: string | null;
  created_at: string;
}

/** @deprecated org-level scaffold */
export interface BusinessSubscription {
  id: string;
  plan: 'free' | 'starter' | 'pro';
  status: 'trialing' | 'active' | 'past_due' | 'cancelled';
  current_period_end?: string | null;
  created_at: string;
  updated_at: string;
}

export interface LocationSubscription {
  id: string;
  business_id: string;
  business_name: string;
  business_city?: string;
  organization_id?: string | null;
  plan: 'standard' | 'complimentary';
  status: 'trialing' | 'active' | 'past_due' | 'cancelled' | 'expired';
  monthly_price_amount: string | number;
  currency: string;
  trial_ends_at?: string | null;
  current_period_start?: string | null;
  current_period_end?: string | null;
  admin_note?: string;
  cancelled_at?: string | null;
  access_allowed: boolean;
  requires_payment?: boolean;
  billing_interval?: BillingPlanId | null;
  scheduled_billing_interval?: BillingPlanId | null;
  discount?: DiscountQuote | null;
  created_at: string;
  updated_at: string;
}

export interface SubscriptionCatalog {
  monthly_price_amount: string;
  monthly_price_vat?: string;
  monthly_price_gross?: string;
  vat_rate_percent?: string;
  currency: string;
  trial_days: number;
  customer_deposits_enabled: boolean;
  billing_note: string;
  revenuecat_product_id?: string;
  revenuecat_entitlement_id?: string;
  plans?: Array<{
    id: BillingPlanId;
    months: number;
    monthly_net: string;
    monthly_vat?: string;
    monthly_gross: string;
    period_net: string;
    period_vat?: string;
    period_gross: string;
    currency: string;
    store_product_id?: string;
  }>;
}

function paymentReturnUrls() {
  if (Platform.OS === 'web') {
    const base = WEB_BASE_URL.replace(/\/+$/, '');
    return {
      success_url: `${base}/appointments?payment=success`,
      cancel_url: `${base}/appointments?payment=cancel`,
    };
  }
  return {
    success_url: Linking.createURL('appointments', {
      queryParams: { payment: 'success' },
    }),
    cancel_url: Linking.createURL('appointments', {
      queryParams: { payment: 'cancel' },
    }),
  };
}

export const payAppointmentDeposit = async (
  appointmentId: string
): Promise<Payment> => {
  const response = await apiClient.post<any>(
    `/payments/appointments/${appointmentId}/pay/`,
    paymentReturnUrls()
  );
  return (response.data?.data || response.data) as Payment;
};

export const getMySubscription = async (): Promise<BusinessSubscription> => {
  const response = await apiClient.get<any>('/payments/subscription/');
  return (response.data?.data || response.data) as BusinessSubscription;
};

export const getMyLocationSubscriptions = async (): Promise<LocationSubscription[]> => {
  const response = await apiClient.get<any>('/payments/location-subscriptions/');
  const data = response.data?.data || response.data;
  return Array.isArray(data) ? data : [];
};

export const getSubscriptionCatalog = async (): Promise<SubscriptionCatalog> => {
  const response = await apiClient.get<any>('/payments/location-subscriptions/catalog/');
  return (response.data?.data || response.data) as SubscriptionCatalog;
};

function subscriptionReturnUrls() {
  if (Platform.OS === 'web') {
    const base = WEB_BASE_URL.replace(/\/+$/, '');
    return {
      success_url: `${base}/business/subscription?checkout=success`,
      cancel_url: `${base}/business/subscription?checkout=cancel`,
    };
  }
  return {
    success_url: Linking.createURL('business/subscription', {
      queryParams: { checkout: 'success' },
    }),
    cancel_url: Linking.createURL('business/subscription', {
      queryParams: { checkout: 'cancel' },
    }),
  };
}

export async function validateDiscountCode(code: string, businessId?: string, plan?: BillingPlanId): Promise<DiscountQuote> {
  const response = await apiClient.post('/payments/discount-codes/validate/', discountValidateBody(code, businessId, plan));
  const data = response.data?.data || response.data;
  if (!isDiscountQuote(data)) {
    throw new Error('Serwer nie zwrócił ceny po rabacie.');
  }
  return data;
}

export async function applyDiscountCode(code: string, businessId: string, plan?: BillingPlanId): Promise<DiscountQuote> {
  const response = await apiClient.post('/payments/discount-codes/apply/', discountApplyBody(code, businessId, plan));
  const data = response.data?.data || response.data;
  if (!isDiscountQuote(data)) {
    throw new Error('Serwer nie potwierdził kodu rabatowego.');
  }
  return data;
}

export async function startLocationCheckout(businessId: string, code?: string, plan: BillingPlanId = 'monthly'): Promise<{
  checkout_url?: string;
  checkout_session_id?: string;
  plan?: BillingPlanId;
  scheduled_plan?: BillingPlanId | null;
  quote?: DiscountQuote | null;
}> {
  const response = await apiClient.post(
    `/payments/location-subscriptions/${businessId}/checkout/`,
    discountCheckoutBody(code, subscriptionReturnUrls(), plan),
  );
  return (response.data?.data || response.data) as {
    checkout_url?: string;
    checkout_session_id?: string;
    plan?: BillingPlanId;
    scheduled_plan?: BillingPlanId | null;
    quote?: DiscountQuote | null;
  };
}
