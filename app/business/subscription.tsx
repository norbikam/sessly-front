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
import { Spacing } from '../../constants/designTokens';
import {
  applyDiscountCode,
  getMyLocationSubscriptions,
  getSubscriptionCatalog,
  LocationSubscription,
  startLocationCheckout,
  SubscriptionCatalog,
} from '../../api/payments';
import { formatApiError, getApiErrorPayload } from '../../api/errors';
import apiClient from '../../api/client';
import {
  hasRevenueCatKey,
  isStoreBillingAvailable,
  openStoreOfferCode,
  prepareLocationPurchase,
  purchaseLocationSubscription,
  restoreLocationPurchases,
} from '../../utils/purchases';
import { notify } from '../../utils/notify';
import { Seo } from '../../components/Seo';
import { classifySubscription } from '../../utils/subscriptionPrice';
import {
  locationCardPrice,
  discountPresentation,
  formatMoneyAmount,
  isDiscountQuote,
  showsDiscountEntry,
  type DiscountQuote,
} from '../../utils/discountQuote';
import {
  isBillingPlan,
  planChangeMessage,
  planCopy,
  plansFromCatalog,
  scheduledPlanMessage,
  type BillingPlanId,
} from '../../utils/billingPlans';
import { DiscountCodeField } from '../../components/billing/DiscountCodeField';
import { PlanPicker } from '../../components/billing/PlanPicker';
import { isAllowedCheckoutUrl } from '../../utils/safeUrl';
import {
  SUBSCRIPTION_WITHDRAWAL,
  periodPricePhrase,
  subscribeButton,
  subscriptionAndroid,
  subscriptionIos,
} from '../../constants/legalUi';
import { DPA_URL, PRICING_URL, PRIVACY_URL, TERMS_URL } from '../../constants/legalVersions';
import { pageFill } from '@/constants/webPaper';
import { APP_STORES_LIVE } from '../../constants/companyImprint';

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
  const [drafts, setDrafts] = useState<Record<string, { code: string; quote: DiscountQuote | null; error: string | null }>>({});
  const [selectedPlans, setSelectedPlans] = useState<Record<string, BillingPlanId>>({});
  const [payNow, setPayNow] = useState<Record<string, boolean>>({});

  const storeReady = isStoreBillingAvailable() && hasRevenueCatKey();

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [locations, cat, verifyRes] = await Promise.all([
        getMyLocationSubscriptions().catch(() => null),
        getSubscriptionCatalog().catch(() => null),
        apiClient.get('/businesses/organization/verification/').catch(() => null),
      ]);
      setSubs(locations || []);
      setCatalog(cat);
      if (!locations) {
        setError('Zaloguj się, żeby zobaczyć lokalizacje. Cena poniżej jest z katalogu.');
      }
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
      const result = await purchaseLocationSubscription(sub.business_id, selectedPlans[sub.business_id] || 'monthly');
      notify(result.ok ? 'Gotowe' : result.pending ? 'Płatność' : 'Płatność', result.message);
      await load();
    } catch (e: any) {
      notify('Błąd', e?.message || 'Zakup nieudany');
    } finally {
      setBusyId(null);
    }
  };

  const onApply = async (sub: LocationSubscription) => {
    const draft = drafts[sub.business_id];
    if (!draft?.code || !draft.quote) return;
    try {
      setBusyId(sub.business_id);
      await applyDiscountCode(draft.code, sub.business_id, selectedPlans[sub.business_id] || 'monthly');
      notify('Kod zastosowany', `Rabat zapisany tylko dla ${sub.business_name}. Inne lokalizacje bez zmian.`);
      await load();
    } catch (e) {
      notify('Kod rabatowy', formatApiError(e, 'Nie udało się zastosować kodu.'));
    } finally {
      setBusyId(null);
    }
  };

  const onCheckout = async (sub: LocationSubscription) => {
    const draft = drafts[sub.business_id];
    const code = sub.discount ? undefined : draft?.code;
    try {
      setBusyId(sub.business_id);
      const plan = selectedPlans[sub.business_id] || 'monthly';
      const result = await startLocationCheckout(sub.business_id, code, plan);
      if (result.scheduled_plan) {
        notify('Plan', scheduledPlanMessage(result.scheduled_plan, formatDate(sub.current_period_end)));
      }
      if (result.quote && isDiscountQuote(result.quote)) {
        setDrafts((current) => ({
          ...current,
          [sub.business_id]: { code: code || sub.discount?.code || '', quote: result.quote as DiscountQuote, error: null },
        }));
      }
      if (result.checkout_url && isAllowedCheckoutUrl(result.checkout_url)) {
        await Linking.openURL(result.checkout_url);
        return;
      }
      notify('Płatność', 'Brak adresu płatności.');
    } catch (e) {
      const payload = getApiErrorPayload(e);
      const quoted = payload.details?.quote;
      if (isDiscountQuote(quoted)) {
        setDrafts((current) => ({
          ...current,
          [sub.business_id]: { code: code || '', quote: quoted, error: null },
        }));
      }
      const status = (e as { response?: { status?: number } })?.response?.status;
      const raw = formatApiError(e, 'Nie udało się otworzyć płatności.');
      const friendly = status === 503
        ? 'Płatność kartą w przeglądarce nie jest jeszcze włączona. Kod rabatowy nie został zużyty.'
        : raw;
      notify('Płatność', friendly);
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
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  useEffect(() => {
    if (!storeReady) return undefined;
    let cancelled = false;
    subs.forEach((sub) => {
      const plan = selectedPlans[sub.business_id] || (isBillingPlan(sub.billing_interval) ? sub.billing_interval : 'monthly');
      void prepareLocationPurchase(sub.business_id, plan).then((prepared) => {
        if (cancelled || !prepared.priceString) return;
        setStorePrices((current) => ({ ...current, [`${sub.business_id}:${plan}`]: prepared.priceString as string }));
      }).catch(() => undefined);
    });
    return () => { cancelled = true; };
  }, [storeReady, subs, selectedPlans]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={Colors.light.accent} size="large" />
      </View>
    );
  }

  const billingPlans = plansFromCatalog(catalog);
  const allComplimentary = subs.length > 0 && subs.every((item) => item.plan === 'complimentary');
  const trialDays = catalog?.trial_days;

  return (
    <View style={styles.container}>
      <Seo title="Subskrypcja" description="Subskrypcja lokalizacji Sessly." noindex />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => goBackToApp(router, Platform.OS === 'web' ? '/home' : '/(tabs)')} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={Colors.light.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Subskrypcja lokalizacji</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {error ? <Text style={styles.error}>{error}</Text> : null}

        {allComplimentary ? (
          <View style={styles.currentCard}>
            <Text style={styles.currentPlan}>Plan bezpłatny przyznany przez Sessly</Text>
            <Text style={styles.note}>
              {subs.length === 1
                ? 'Ta lokalizacja nie wymaga subskrypcji ani kodu rabatowego.'
                : 'Te lokalizacje nie wymagają subskrypcji ani kodu rabatowego.'}
            </Text>
          </View>
        ) : (
        <View style={styles.currentCard}>
          <Text style={styles.currentLabel}>Model rozliczeń</Text>
          <Text style={styles.currentPlan}>Każde miejsce ma własny plan</Text>
          <Text style={styles.note}>
            Miesiąc, 6 miesięcy albo rok. Płatność z góry za cały okres, potem odnowienie na taki sam okres.
            {trialDays ? ` Nowa lokalizacja: ${trialDays} dni bez opłat.` : ''}
            {' '}Zmiana planu zaczyna się po końcu opłaconego okresu.
          </Text>
          {APP_STORES_LIVE && Platform.OS !== 'web' ? (
            <View style={styles.storeLinks}>
              <TouchableOpacity onPress={() => Linking.openURL(IOS_STORE_URL)}>
                <Text style={styles.storeLinkLight}>Otwórz w App Store</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => Linking.openURL(ANDROID_STORE_URL)}>
                <Text style={styles.storeLinkLight}>Otwórz w Google Play</Text>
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
        )}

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
            const offerCode = showsDiscountEntry(sub.plan);
            const saved = sub.discount && isDiscountQuote(sub.discount) ? sub.discount : null;
            const draft = drafts[sub.business_id];
            const selected = selectedPlans[sub.business_id]
              || (isBillingPlan(sub.billing_interval) ? sub.billing_interval : 'monthly');
            const selectedPlan = billingPlans.find((item) => item.id === selected) || billingPlans[0];
            const selectedCopy = planCopy(selectedPlan, billingPlans);
            const currentInterval = isBillingPlan(sub.billing_interval) ? sub.billing_interval : null;
            const upcoming = isBillingPlan(sub.scheduled_billing_interval) ? sub.scheduled_billing_interval : null;
            const paidChange = offerCode
              && currentInterval
              && selected !== currentInterval
              && Boolean(sub.current_period_end)
              && sub.access_allowed
              && !needsPay;
            const cardPrice = locationCardPrice({
              plan: sub.plan,
              name: sub.business_name,
              regularLabel: `${selectedCopy.monthlyNet}, ${selectedCopy.periodGross}`,
              quote: saved || draft?.quote || null,
            });
            const choosePlan = (planId: BillingPlanId) => {
              setSelectedPlans((current) => ({ ...current, [sub.business_id]: planId }));
              setDrafts((current) => {
                const existing = current[sub.business_id];
                if (!existing?.code) return current;
                return {
                  ...current,
                  [sub.business_id]: {
                    ...existing,
                    quote: null,
                    error: 'Sprawdź kod ponownie — dotyczy wybranego planu.',
                  },
                };
              });
            };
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
                <View style={styles.priceBlock}>
                  {sub.plan === 'complimentary' || saved || draft?.quote ? (
                    <Text style={styles.priceNet}>{cardPrice.price}</Text>
                  ) : (
                    <>
                      <Text style={styles.priceNet}>{selectedCopy.monthlyNet}</Text>
                      <Text style={styles.priceGross}>{selectedCopy.periodGross}</Text>
                    </>
                  )}
                </View>
                {cardPrice.scope ? <Text style={styles.scope}>{cardPrice.scope}</Text> : null}
                <Text style={styles.statusLine}>{access.detail}</Text>
                {offerCode ? (
                  <PlanPicker plans={billingPlans} value={selected} onChange={choosePlan} />
                ) : null}
                {upcoming && sub.current_period_end ? (
                  <Text style={styles.meta}>{scheduledPlanMessage(upcoming, formatDate(sub.current_period_end))}</Text>
                ) : null}
                {paidChange && selected !== upcoming ? (
                  <Text style={styles.meta}>{planChangeMessage(formatDate(sub.current_period_end))}</Text>
                ) : null}
                {saved ? (
                  <Text style={styles.meta}>
                    Zapisany kod {saved.code} tylko dla {sub.business_name}. {discountPresentation(saved).duration}
                  </Text>
                ) : null}
                {offerCode && Platform.OS === 'web' && !saved ? (
                  <DiscountCodeField
                    businessId={sub.business_id}
                    placeName={sub.business_name}
                    plan={selected}
                    onChange={(code, quote, error) => {
                      setDrafts((current) => ({ ...current, [sub.business_id]: { code, quote, error } }));
                    }}
                  />
                ) : null}
                {offerCode && Platform.OS === 'web' ? (
                  <View style={styles.actions}>
                    {sub.status === 'trialing' && draft?.quote && !saved ? (
                      <TouchableOpacity
                        style={[styles.buyBtn, busy && styles.btnDisabled]}
                        disabled={busy}
                        onPress={() => void onApply(sub)}
                      >
                        <Text style={styles.buyBtnText}>Zapisz rabat na okres próbny</Text>
                      </TouchableOpacity>
                    ) : null}
                    {sub.status === 'trialing' && !payNow[sub.business_id] ? (
                      <TouchableOpacity style={styles.restoreBtn} onPress={() => setPayNow((current) => ({ ...current, [sub.business_id]: true }))}>
                        <Text style={styles.restoreBtnText}>Aktywuj teraz</Text>
                      </TouchableOpacity>
                    ) : null}
                    {sub.status === 'trialing' && payNow[sub.business_id] ? (
                      <Text style={styles.meta}>
                        Okres próbny {sub.business_name} trwa do {formatDate(sub.trial_ends_at)}. Jeśli zapłacisz teraz, płatny okres zacznie się od razu, a pozostałe dni próbne przepadną.
                      </Text>
                    ) : null}
                    {(needsPay || payNow[sub.business_id] || paidChange) ? (
                      <TouchableOpacity
                        style={[needsPay || paidChange ? styles.buyBtn : styles.restoreBtn, (busy || Boolean(draft?.error)) && styles.btnDisabled]}
                        disabled={busy || Boolean(draft?.error)}
                        onPress={() => void onCheckout(sub)}
                      >
                        <Text style={needsPay || paidChange ? styles.buyBtnText : styles.restoreBtnText}>
                          {paidChange && !needsPay
                            ? `Ustaw od ${formatDate(sub.current_period_end)}`
                            : `Zapłać za ${sub.business_name}`}
                        </Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>
                ) : null}
                {offerCode ? (
                  <View style={styles.offer}>
                    <Text style={styles.offerTitle}>{`Sessly dla Salonów — Subskrypcja Lokalizacji „${sub.business_name}”`}</Text>
                    {sub.status === 'trialing' && sub.trial_ends_at ? (
                      <Text style={styles.offerBody}>
                        {`Okres próbny tej Lokalizacji trwa do ${formatDate(sub.trial_ends_at)} i jest bezpłatny. Jeśli kupisz subskrypcję teraz, płatny okres zacznie się od razu, a pozostałe dni próbne przepadną — możesz też kupić ją bliżej końca okresu próbnego.`}
                      </Text>
                    ) : null}
                    <Text style={styles.offerBody}>
                      {`${periodPricePhrase(`${formatMoneyAmount(selectedPlan.period_gross)} brutto`, selected)}, bez limitu pracowników, bez prowizji od wizyt.`}
                    </Text>
                    {Platform.OS === 'web' ? null : (
                      <Text style={styles.offerBody}>{Platform.OS === 'android' ? subscriptionAndroid(selected) : subscriptionIos(selected)}</Text>
                    )}
                    {Platform.OS === 'web' ? null : <Text style={styles.offerBody}>{SUBSCRIPTION_WITHDRAWAL}</Text>}
                    <View style={styles.legalLinks}>
                      {[
                        { label: 'Regulamin', url: TERMS_URL },
                        { label: 'Prywatność', url: PRIVACY_URL },
                        { label: 'Cennik', url: PRICING_URL },
                        { label: 'Umowa powierzenia', url: DPA_URL },
                      ].map((link, index) => (
                        <View key={link.label} style={styles.legalLinkItem}>
                          {index > 0 ? <Text style={styles.linkSep}>·</Text> : null}
                          <Text
                            style={styles.storeLink}
                            numberOfLines={1}
                            onPress={() => Linking.openURL(link.url)}
                          >
                            {link.label}
                          </Text>
                        </View>
                      ))}
                    </View>
                  </View>
                ) : null}
                {sub.plan === 'complimentary' ? null : (
                  <View style={styles.periodNotes}>
                    {sub.trial_ends_at ? <Text style={styles.periodNote}>Okres próbny do: {formatDate(sub.trial_ends_at)}</Text> : null}
                    {sub.current_period_end ? <Text style={styles.periodNote}>Opłacone do: {formatDate(sub.current_period_end)}</Text> : null}
                  </View>
                )}
                {offerCode && Platform.OS !== 'web' ? (
                  <TouchableOpacity
                    style={styles.restoreBtn}
                    onPress={() => {
                      void openStoreOfferCode(sub.business_id).then((result) => notify('Kod rabatowy', result.message));
                    }}
                  >
                    <Text style={styles.restoreBtnText}>Masz kod rabatowy?</Text>
                  </TouchableOpacity>
                ) : null}

                {offerCode && Platform.OS !== 'web' ? (
                  <View style={styles.actions}>
                    {needsPay || sub.status === 'trialing' || paidChange ? (
                      <TouchableOpacity
                        style={[styles.buyBtn, (!storeReady || busy) && styles.btnDisabled]}
                        disabled={!storeReady || busy}
                        onPress={() => void onPurchase(sub)}
                      >
                        {busy ? (
                          <ActivityIndicator color="#fff" />
                        ) : (
                          <Text style={styles.buyBtnText}>
                            {paidChange && !needsPay
                              ? `Ustaw od ${formatDate(sub.current_period_end)}`
                              : subscribeButton(storePrices[`${sub.business_id}:${selected}`] || `${formatMoneyAmount(selectedPlan.period_gross)} brutto`, selected)}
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
  container: { flex: 1, backgroundColor: pageFill('#F8FAFC') },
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
  content: { padding: Spacing.lg, paddingBottom: Spacing.xl, width: '100%', maxWidth: 720, alignSelf: 'center' },
  error: { color: '#b91c1c', marginBottom: 12 },
  currentCard: {
    backgroundColor: '#111827',
    borderRadius: 20,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  currentLabel: {
    color: '#9CA3AF',
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  currentPlan: { color: '#fff', fontSize: 18, fontWeight: '800', marginTop: 6, lineHeight: 26 },
  currentStatus: { color: '#D1D5DB', marginTop: 6 },
  note: { color: '#9CA3AF', fontSize: 14, marginTop: Spacing.md, lineHeight: 20 },
  warn: { color: '#FBBF24', fontSize: 12, marginTop: 10, lineHeight: 18 },
  storeLinks: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 12 },
  legalLinks: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: Spacing.sm,
    rowGap: Spacing.sm,
    marginTop: Spacing.md,
  },
  legalLinkItem: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, flexShrink: 0 },
  linkSep: { color: '#94A3B8', fontSize: 14, lineHeight: 20 },
  storeLink: { color: '#5B21B6', fontWeight: '800', fontSize: 14, lineHeight: 20 },
  storeLinkLight: { color: '#E9D5FF', fontWeight: '800', fontSize: 14, minHeight: 44, textAlignVertical: 'center' },
  verifyCard: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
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
    marginBottom: Spacing.sm,
  },
  empty: { color: '#64748B', marginBottom: 12 },
  planCard: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    width: '100%',
    minWidth: 0,
    alignSelf: 'stretch',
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
  priceBlock: { marginTop: Spacing.md, gap: Spacing.xs },
  priceNet: { fontSize: 16, fontWeight: '800', color: '#1E293B', lineHeight: 22 },
  priceGross: { fontSize: 14, fontWeight: '600', color: '#64748B', lineHeight: 20 },
  scope: { color: '#5B21B6', fontSize: 14, lineHeight: 20, fontWeight: '700', marginTop: Spacing.sm },
  quoteBox: { marginTop: 10, padding: 12, borderRadius: 12, backgroundColor: '#F5F3FF', gap: 4 },
  quoteTitle: { fontWeight: '800', color: '#5B21B6' },
  statusLine: { color: '#64748B', fontSize: 14, lineHeight: 20, marginTop: Spacing.sm },
  offer: { marginTop: Spacing.lg, gap: Spacing.sm },
  offerTitle: { color: '#0F172A', fontSize: 15, fontWeight: '800', lineHeight: 22 },
  offerBody: { color: '#334155', fontSize: 14, lineHeight: 20 },
  periodNotes: { marginTop: Spacing.md, gap: Spacing.xs },
  periodNote: { color: '#64748B', fontSize: 14, lineHeight: 20 },
  meta: { color: '#64748B', fontSize: 14, lineHeight: 20, marginTop: Spacing.sm },
  badge: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeWarn: { backgroundColor: '#FEE2E2' },
  badgeText: { color: Colors.light.accent, fontWeight: '700', fontSize: 12 },
  badgeTextWarn: { color: '#B91C1C' },
  actions: { marginTop: Spacing.lg, gap: Spacing.sm, width: '100%', minWidth: 0 },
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
