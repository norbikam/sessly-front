import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
  ScrollView,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { goBackToApp } from '../../utils/navigation';
import Colors from '../../constants/Colors';
import {
  getMyLocationSubscriptions,
  getSubscriptionCatalog,
  LocationSubscription,
  SubscriptionCatalog,
} from '../../api/payments';
import apiClient from '../../api/client';
import {
  hasRevenueCatKey,
  isStoreBillingAvailable,
  prepareLocationPurchase,
  purchaseLocationSubscription,
  restoreLocationPurchases,
} from '../../utils/purchases';
import { notify } from '../../utils/notify';
import { Seo } from '../../components/Seo';
import {
  classifySubscription,
  DEFAULT_LOCATION_PRICE_NET_PLN,
  DEFAULT_TRIAL_DAYS,
  subscriptionPriceLabel,
} from '../../utils/subscriptionPrice';
import {
  SUBSCRIPTION_ANDROID,
  SUBSCRIPTION_IOS,
  SUBSCRIPTION_WITHDRAWAL,
  subscribeButton,
  subscriptionVariantA,
  subscriptionVariantB,
} from '../../constants/legalUi';
import { DPA_URL, PRICING_URL, PRIVACY_URL, TERMS_URL } from '../../constants/legalVersions';

const STATUS_PL: Record<string, string> = {
  trialing: 'Okres próbny',
  active: 'Aktywna',
  past_due: 'Zaległość',
  cancelled: 'Anulowana',
  expired: 'Wygasła',
};

function formatDate(value?: string | null) {
  if (!value) return '—';
  try {
    return new Date(value).toLocaleDateString('pl-PL');
  } catch {
    return value;
  }
}

const IOS_STORE_URL = process.env.EXPO_PUBLIC_IOS_STORE_URL || 'https://apps.apple.com/search?term=Sessly';
const ANDROID_STORE_URL = process.env.EXPO_PUBLIC_ANDROID_STORE_URL || 'https://play.google.com/store/search?q=Sessly&c=apps';

export default function BusinessSubscriptionScreen() {
  const [loading, setLoading] = useState(true);
  const [subs, setSubs] = useState<LocationSubscription[]>([]);
  const [catalog, setCatalog] = useState<SubscriptionCatalog | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [verification, setVerification] = useState<string | null>(null);
  const [requestingVerify, setRequestingVerify] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [storePrices, setStorePrices] = useState<Record<string, string>>({});

  const storeReady = isStoreBillingAvailable() && hasRevenueCatKey();

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [locations, cat, verifyRes] = await Promise.all([
        getMyLocationSubscriptions(),
        getSubscriptionCatalog().catch(() => null),
        apiClient.get('/businesses/organization/verification/').catch(() => null),
      ]);
      setSubs(locations);
      setCatalog(cat);
      const status =
        verifyRes?.data?.data?.verification_status ||
        verifyRes?.data?.verification_status ||
        null;
      setVerification(status);
    } catch {
      setError('Nie udało się pobrać subskrypcji lokalizacji.');
    } finally {
      setLoading(false);
    }
  }, []);

  const requestVerification = async () => {
    try {
      setRequestingVerify(true);
      setError(null);
      const res = await apiClient.post('/businesses/organization/verification/', {});
      const nextStatus =
        res.data?.data?.verification_status ||
        res.data?.verification_status ||
        'pending';
      setVerification(nextStatus);
      notify(
        'Wniosek wysłany',
        'Firma trafiła do kolejki weryfikacji Sessly. Status zobaczysz tutaj — po zatwierdzeniu zmieni się na „zatwierdzona”.',
      );
    } catch (e: any) {
      const message =
        e?.response?.data?.message ||
        e?.response?.data?.detail ||
        e?.response?.data?.error?.message ||
        'Nie udało się wysłać wniosku.';
      setError(message);
      notify('Weryfikacja', message);
    } finally {
      setRequestingVerify(false);
    }
  };

  const onPurchase = async (sub: LocationSubscription) => {
    try {
      setBusyId(sub.business_id);
      const result = await purchaseLocationSubscription(sub.business_id);
      notify(result.ok ? 'Gotowe' : result.pending ? 'Płatność' : 'Płatność', result.message);
      await load();
    } catch (e: any) {
      notify('Błąd', e?.message || 'Zakup nieudany');
    } finally {
      setBusyId(null);
    }
  };

  const onRestore = async (sub: LocationSubscription) => {
    try {
      setBusyId(sub.business_id);
      const result = await restoreLocationPurchases(sub.business_id);
      notify(result.ok ? 'Przywrócono' : 'Restore', result.message);
      await load();
    } catch (e: any) {
      notify('Błąd', e?.message || 'Restore nieudany');
    } finally {
      setBusyId(null);
    }
  };

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!storeReady) return undefined;
    let cancelled = false;
    subs.forEach((sub) => {
      void prepareLocationPurchase(sub.business_id).then((prepared) => {
        if (cancelled || !prepared.priceString) return;
        setStorePrices((current) => ({ ...current, [sub.business_id]: prepared.priceString as string }));
      }).catch(() => undefined);
    });
    return () => { cancelled = true; };
  }, [storeReady, subs]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={Colors.light.accent} size="large" />
      </View>
    );
  }

  const netAmount = Number(catalog?.monthly_price_amount);
  const net = Number.isFinite(netAmount) && netAmount > 0 && netAmount !== 99
    ? netAmount
    : DEFAULT_LOCATION_PRICE_NET_PLN;
  const price = subscriptionPriceLabel(net, catalog?.currency || 'PLN');
  const trialDays = catalog?.trial_days ?? DEFAULT_TRIAL_DAYS;

  return (
    <View style={styles.container}>
      <Seo title="Subskrypcja" description="Subskrypcja lokalizacji Sessly." noindex />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => goBackToApp(router, '/(tabs)')} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={Colors.light.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Subskrypcja lokalizacji</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {error ? <Text style={styles.error}>{error}</Text> : null}

        <View style={styles.currentCard}>
          <Text style={styles.currentLabel}>Model rozliczeń</Text>
          <Text style={styles.currentPlan}>{price}</Text>
          <Text style={styles.currentStatus}>za każde miejsce (lokalizację). Cena przycisku zakupu pochodzi ze sklepu.</Text>
          <Text style={styles.note}>
            Start: {trialDays} dni bez opłat za każdą lokalizację. Potem {price}.
            Płatność idzie przez App Store albo Google Play. Na webie ten ekran pokazuje status — zakup jest w aplikacji mobilnej.
          </Text>
          {Platform.OS === 'web' ? (
            <View style={styles.storeLinks}>
              <TouchableOpacity onPress={() => Linking.openURL(IOS_STORE_URL)}>
                <Text style={styles.storeLink}>Otwórz w App Store</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => Linking.openURL(ANDROID_STORE_URL)}>
                <Text style={styles.storeLink}>Otwórz w Google Play</Text>
              </TouchableOpacity>
            </View>
          ) : null}
          {!storeReady && Platform.OS !== 'web' ? (
            <Text style={styles.warn}>
              Brak kluczy RevenueCat w tym buildzie — dodaj EXPO_PUBLIC_REVENUECAT_IOS_KEY /
              ANDROID_KEY w EAS.
            </Text>
          ) : null}
        </View>

        <View style={styles.verifyCard}>
          <Text style={styles.verifyTitle}>Weryfikacja firmy</Text>
          <Text style={styles.verifyStatus}>
            Status:{' '}
            {verification === 'approved'
              ? 'zatwierdzona'
              : verification === 'rejected'
                ? 'odrzucona'
                : verification === 'pending'
                  ? 'oczekuje na przegląd'
                  : 'brak danych'}
          </Text>
          <Text style={styles.note}>
            Po wysłaniu zespół Sessly sprawdza dane firmy (m.in. NIP) w panelu admina.
            Status zmienia się tutaj po decyzji — nic więcej nie musisz robić.
          </Text>
          {verification !== 'approved' ? (
            <TouchableOpacity
              style={styles.verifyBtn}
              onPress={requestVerification}
              disabled={requestingVerify}
            >
              <Text style={styles.verifyBtnText}>
                {requestingVerify
                  ? 'Wysyłanie…'
                  : verification === 'pending'
                    ? 'Wyślij ponownie do weryfikacji'
                    : 'Wyślij do weryfikacji'}
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>

        <Text style={styles.section}>Twoje lokalizacje</Text>
        {subs.length === 0 ? (
          <Text style={styles.empty}>Brak lokalizacji — dodaj miejsce w panelu salonu.</Text>
        ) : (
          subs.map((sub) => {
            const access = classifySubscription(sub);
            const needsPay = access.needsPay;
            const busy = busyId === sub.business_id;
            return (
              <View
                key={sub.id}
                style={[
                  styles.planCard,
                  sub.access_allowed ? styles.planCardOk : styles.planCardWarn,
                ]}
              >
                <View style={styles.planHeader}>
                  <Text style={styles.planTitle}>{sub.business_name}</Text>
                  <View
                    style={[styles.badge, !sub.access_allowed && styles.badgeWarn]}
                  >
                    <Text
                      style={[
                        styles.badgeText,
                        !sub.access_allowed && styles.badgeTextWarn,
                      ]}
                    >
                      {STATUS_PL[sub.status] || sub.status}
                    </Text>
                  </View>
                </View>
                {sub.business_city ? (
                  <Text style={styles.city}>{sub.business_city}</Text>
                ) : null}
                <Text style={styles.planPrice}>
                  {sub.plan === 'complimentary'
                    ? 'Complimentary (bez opłat)'
                    : subscriptionPriceLabel(Number(sub.monthly_price_amount), sub.currency || 'PLN')}
                </Text>
                <Text style={styles.meta}>{access.detail}</Text>
                <Text style={styles.meta}>
                  {sub.status === 'trialing' && sub.trial_ends_at
                    ? subscriptionVariantA(sub.business_name, formatDate(sub.trial_ends_at), storePrices[sub.business_id] || 'cena ze sklepu')
                    : subscriptionVariantB(sub.business_name, storePrices[sub.business_id] || 'cena ze sklepu')}
                </Text>
                <Text style={styles.meta}>{Platform.OS === 'android' ? SUBSCRIPTION_ANDROID : SUBSCRIPTION_IOS}</Text>
                <Text style={styles.meta}>{SUBSCRIPTION_WITHDRAWAL}</Text>
                <Text style={styles.storeLink} onPress={() => Linking.openURL(TERMS_URL)}>Regulamin (EULA)</Text>
                <Text style={styles.storeLink} onPress={() => Linking.openURL(PRIVACY_URL)}>Polityka prywatności</Text>
                <Text style={styles.storeLink} onPress={() => Linking.openURL(PRICING_URL)}>Cennik</Text>
                <Text style={styles.storeLink} onPress={() => Linking.openURL(DPA_URL)}>Umowa powierzenia</Text>
                <Text style={styles.meta}>Trial do: {formatDate(sub.trial_ends_at)}</Text>
                <Text style={styles.meta}>
                  Okres do: {formatDate(sub.current_period_end)}
                </Text>

                {Platform.OS !== 'web' && sub.plan !== 'complimentary' ? (
                  <View style={styles.actions}>
                    {needsPay || sub.status === 'trialing' ? (
                      <TouchableOpacity
                        style={[styles.buyBtn, (!storeReady || busy) && styles.btnDisabled]}
                        disabled={!storeReady || busy}
                        onPress={() => void onPurchase(sub)}
                      >
                        {busy ? (
                          <ActivityIndicator color="#fff" />
                        ) : (
                          <Text style={styles.buyBtnText}>
                            {subscribeButton(storePrices[sub.business_id] || 'cena ze sklepu')}
                          </Text>
                        )}
                      </TouchableOpacity>
                    ) : null}
                    <TouchableOpacity
                      style={[styles.restoreBtn, (!storeReady || busy) && styles.btnDisabled]}
                      disabled={!storeReady || busy}
                      onPress={() => void onRestore(sub)}
                    >
                      <Text style={styles.restoreBtnText}>Przywróć zakup</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.restoreBtn} onPress={() => void load()} disabled={busy}>
                      <Text style={styles.restoreBtnText}>Odśwież status</Text>
                    </TouchableOpacity>
                  </View>
                ) : null}
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  backBtn: { marginRight: 15 },
  title: { fontSize: 20, fontWeight: '800', color: Colors.light.text },
  content: { padding: 20, paddingBottom: 40 },
  error: { color: '#b91c1c', marginBottom: 12 },
  currentCard: {
    backgroundColor: '#111827',
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
  },
  currentLabel: {
    color: '#9CA3AF',
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  currentPlan: { color: '#fff', fontSize: 28, fontWeight: '800', marginTop: 6 },
  currentStatus: { color: '#D1D5DB', marginTop: 6 },
  note: { color: '#9CA3AF', fontSize: 12, marginTop: 12, lineHeight: 18 },
  warn: { color: '#FBBF24', fontSize: 12, marginTop: 10, lineHeight: 18 },
  storeLinks: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 12 },
  storeLink: { color: '#C4B5FD', fontWeight: '800', fontSize: 14, minHeight: 44, textAlignVertical: 'center' },
  verifyCard: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  verifyTitle: { fontSize: 16, fontWeight: '800', color: '#111' },
  verifyStatus: { marginTop: 6, color: '#4B5563', fontSize: 14 },
  verifyBtn: {
    marginTop: 12,
    backgroundColor: Colors.light.accent,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  verifyBtnText: { color: '#fff', fontWeight: '800' },
  section: {
    fontSize: 14,
    fontWeight: '800',
    color: '#64748B',
    textTransform: 'uppercase',
    marginBottom: 10,
  },
  empty: { color: '#64748B', marginBottom: 12 },
  planCard: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 18,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  planCardOk: { borderColor: '#A7F3D0' },
  planCardWarn: { borderColor: '#FECACA' },
  planHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  planTitle: { flex: 1, fontSize: 18, fontWeight: '800', color: '#111' },
  city: { color: '#6B7280', marginTop: 4 },
  planPrice: { fontSize: 15, fontWeight: '600', color: '#4B5563', marginVertical: 8 },
  meta: { color: '#6B7280', fontSize: 13, marginTop: 2 },
  badge: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeWarn: { backgroundColor: '#FEE2E2' },
  badgeText: { color: Colors.light.accent, fontWeight: '700', fontSize: 12 },
  badgeTextWarn: { color: '#B91C1C' },
  actions: { marginTop: 14, gap: 8 },
  buyBtn: {
    backgroundColor: Colors.light.accent,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  buyBtnText: { color: '#fff', fontWeight: '800' },
  restoreBtn: {
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  restoreBtnText: { color: '#334155', fontWeight: '700' },
  btnDisabled: { opacity: 0.5 },
});
