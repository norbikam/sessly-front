import { Linking, Platform } from 'react-native';
import Constants from 'expo-constants';

import apiClient from '../api/client';
import { isBillingPlan, storeProductId, type BillingPlanId } from './billingPlans';
import { missingProductMessage, selectStorePackage } from './purchasePolicy';
import { accessDecision } from './securityPolicy';

type PurchasesModule = typeof import('react-native-purchases');

let Purchases: PurchasesModule['default'] | null = null;
let sdkConfigured = false;
let loggedInAs: string | null = null;

async function locationAccessAllowed(businessId: string): Promise<boolean> {
  try {
    const response = await apiClient.get<any>(
      `/payments/location-subscriptions/${businessId}/`,
    );
    const data = response.data?.data || response.data;
    return data?.access_allowed === true;
  } catch {
    return false;
  }
}

function apiKeyForPlatform(): string {
  const extra = (Constants.expoConfig?.extra || {}) as Record<string, string | undefined>;
  if (Platform.OS === 'ios') {
    return (
      process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY ||
      extra.revenueCatIosKey ||
      ''
    );
  }
  if (Platform.OS === 'android') {
    return (
      process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY ||
      extra.revenueCatAndroidKey ||
      ''
    );
  }
  return '';
}

export function isStoreBillingAvailable(): boolean {
  return Platform.OS === 'ios' || Platform.OS === 'android';
}

export function hasRevenueCatKey(): boolean {
  return Boolean(apiKeyForPlatform());
}

async function loadPurchases(): Promise<PurchasesModule['default'] | null> {
  if (!isStoreBillingAvailable()) return null;
  if (Purchases) return Purchases;
  try {
    const mod = await import('react-native-purchases');
    Purchases = mod.default;
    return Purchases;
  } catch {
    return null;
  }
}

/** Log into RevenueCat as loc_<businessId> for 1:1 location billing. */
export async function prepareLocationPurchase(businessId: string, plan?: BillingPlanId): Promise<{
  appUserId: string;
  productId: string;
  priceString: string | null;
  packageToBuy: import('react-native-purchases').PurchasesPackage | null;
  offeringError?: string;
}> {
  const { data } = await apiClient.get<any>(
    `/payments/location-subscriptions/${businessId}/offer/`
  );
  const offer = data?.data || data;
  const appUserId: string = offer.revenuecat_app_user_id;
  const offered = typeof offer.product_id === 'string' ? offer.product_id : '';
  const productId = plan
    ? storeProductId(plan)
    : (isBillingPlan(offered) ? storeProductId(offered) : offered || storeProductId('monthly'));

  const RC = await loadPurchases();
  const key = apiKeyForPlatform();
  if (!RC || !key) {
    return {
      appUserId,
      productId,
      priceString: null,
      packageToBuy: null,
      offeringError: 'Brak klucza RevenueCat w buildzie (EXPO_PUBLIC_REVENUECAT_*_KEY).',
    };
  }

  if (!sdkConfigured) {
    RC.configure({ apiKey: key });
    sdkConfigured = true;
  }
  if (loggedInAs !== appUserId) {
    await RC.logIn(appUserId);
    loggedInAs = appUserId;
  }

  try {
    await RC.setAttributes({ business_id: businessId });
  } catch {
    // optional
  }

  const offerings = await RC.getOfferings();
  const current = offerings.current;
  const packageToBuy = selectStorePackage(
    (current?.availablePackages || []).map((item) => ({
      identifier: item.identifier,
      productIdentifier: item.product.identifier,
      pack: item,
    })),
    productId,
  )?.pack || null;

  return {
    appUserId,
    productId,
    priceString: packageToBuy?.product.priceString || null,
    packageToBuy,
    offeringError: packageToBuy ? undefined : missingProductMessage(productId),
  };
}

export async function purchaseLocationSubscription(businessId: string, plan: BillingPlanId = 'monthly'): Promise<{
  ok: boolean;
  pending?: boolean;
  message: string;
}> {
  if (!isStoreBillingAvailable()) {
    return {
      ok: false,
      message: 'Zakupy w sklepie działają tylko w aplikacji iOS / Android.',
    };
  }

  const prepared = await prepareLocationPurchase(businessId, plan);
  const RC = await loadPurchases();
  if (!RC || !prepared.packageToBuy) {
    return {
      ok: false,
      message: prepared.offeringError || 'Nie udało się przygotować zakupu.',
    };
  }

  try {
    await RC.purchasePackage(prepared.packageToBuy);
    // The client picks the store product. Access is granted only after the API
    // reports access_allowed (RevenueCat webhook), not from the local receipt.
    return accessDecision(await locationAccessAllowed(businessId));
  } catch (e: any) {
    if (e?.userCancelled) {
      return { ok: false, message: 'Anulowano.' };
    }
    return {
      ok: false,
      message: e?.message || 'Nie udało się dokończyć zakupu.',
    };
  }
}

export async function restoreLocationPurchases(businessId: string): Promise<{
  ok: boolean;
  message: string;
}> {
  if (!isStoreBillingAvailable()) {
    return { ok: false, message: 'Restore tylko na iOS / Android.' };
  }
  const prepared = await prepareLocationPurchase(businessId);
  const RC = await loadPurchases();
  if (!RC) {
    return { ok: false, message: prepared.offeringError || 'SDK niedostępne.' };
  }
  try {
    await RC.restorePurchases();
    const allowed = await locationAccessAllowed(businessId);
    return {
      ok: allowed,
      message: allowed
        ? 'Serwer potwierdził przywrócony dostęp.'
        : 'Nie znaleziono aktywnej subskrypcji dla tej lokalizacji.',
    };
  } catch (e: any) {
    return { ok: false, message: e?.message || 'Restore nieudany.' };
  }
}

const PLAY_REDEEM_URL = 'https://play.google.com/redeem';

/** Store offer codes stay in App Store / Google Play. Never posted to the Sessly API. */
export async function openStoreOfferCode(businessId?: string): Promise<{ ok: boolean; message: string }> {
  try {
    if (businessId) await prepareLocationPurchase(businessId);
    if (Platform.OS === 'android') {
      await Linking.openURL(PLAY_REDEEM_URL);
      return {
        ok: true,
        message: 'Otworzyliśmy realizację kodu w Google Play. Kod nie trafia do Sessly.',
      };
    }
    if (Platform.OS !== 'ios') {
      return { ok: false, message: 'Kod sklepowy jest w aplikacji iOS i Android.' };
    }
    const RC = await loadPurchases();
    const key = apiKeyForPlatform();
    if (!RC || !key) {
      return { ok: false, message: 'Brak klucza App Store w tym buildzie.' };
    }
    if (!sdkConfigured) {
      RC.configure({ apiKey: key });
      sdkConfigured = true;
    }
    await RC.presentCodeRedemptionSheet();
    return { ok: true, message: 'Wpisz kod w arkuszu App Store. Sessly go nie zapisuje.' };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Nie udało się otworzyć kodu w sklepie.';
    return { ok: false, message };
  }
}
