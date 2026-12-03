import React, { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Spacing } from '../../constants/designTokens';
import { validateDiscountCode } from '../../api/payments';
import { formatApiError } from '../../api/errors';
import { type BillingPlanId } from '../../utils/billingPlans';
import { discountPresentation, formatMoneyAmount, type DiscountQuote } from '../../utils/discountQuote';

type Props = {
  businessId: string;
  placeName: string;
  plan: BillingPlanId;
  onChange: (code: string, quote: DiscountQuote | null, error: string | null) => void;
};

export function DiscountCodeField({ businessId, placeName, plan, onChange }: Props) {
  const [code, setCode] = useState('');
  const [checking, setChecking] = useState(false);
  const [quote, setQuote] = useState<DiscountQuote | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [seenPlan, setSeenPlan] = useState(plan);
  if (seenPlan !== plan) {
    setSeenPlan(plan);
    setQuote(null);
    setError(code.trim() ? 'Sprawdź kod ponownie — dotyczy wybranego planu.' : null);
  }

  const apply = async () => {
    const trimmed = code.trim().toUpperCase();
    if (!trimmed) {
      setQuote(null);
      setError('Wpisz kod rabatowy.');
      onChange('', null, 'Wpisz kod rabatowy.');
      return;
    }
    try {
      setChecking(true);
      setError(null);
      const next = await validateDiscountCode(trimmed, businessId, plan);
      setQuote(next);
      onChange(trimmed, next, null);
    } catch (err) {
      const message = formatApiError(err, 'Nie udało się sprawdzić kodu rabatowego.');
      setQuote(null);
      setError(message);
      onChange(trimmed, null, message);
    } finally {
      setChecking(false);
    }
  };

  const view = quote ? discountPresentation(quote) : null;

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>Kod rabatowy dla {placeName}</Text>
      <View style={styles.row}>
        <TextInput
          value={code}
          onChangeText={(value) => {
            setCode(value.toUpperCase());
            setQuote(null);
            setError(null);
          }}
          autoCapitalize="characters"
          autoCorrect={false}
          placeholder="WELCOME"
          placeholderTextColor="#94A3B8"
          style={styles.input}
        />
        <TouchableOpacity style={styles.button} onPress={() => void apply()} disabled={checking}>
          {checking ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Zastosuj</Text>}
        </TouchableOpacity>
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {view ? (
        <View style={styles.quote}>
          {quote?.description ? <Text style={styles.quoteTitle}>{quote.description}</Text> : null}
          <Text style={styles.quoteLine}>
            {quote?.period_discounted?.gross
              ? `${formatMoneyAmount(quote.period_discounted.net)} netto, ${formatMoneyAmount(quote.period_discounted.gross)} brutto za cały okres`
              : view.now}
          </Text>
          <Text style={styles.quoteLine}>{view.duration}</Text>
          {view.after ? <Text style={styles.quoteLine}>{view.after}</Text> : null}
          {quote?.extra_trial_days ? (
            <Text style={styles.quoteLine}>Okres próbny dłuższy o {quote.extra_trial_days} dni.</Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: Spacing.lg, gap: Spacing.sm, width: '100%', minWidth: 0, alignSelf: 'stretch' },
  label: { fontSize: 15, fontWeight: '800', color: '#0F172A', lineHeight: 22 },
  row: { flexDirection: 'row', gap: Spacing.sm, alignItems: 'center', width: '100%', minWidth: 0 },
  input: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#fff',
    paddingHorizontal: Spacing.md,
    fontSize: 16,
    color: '#0F172A',
  },
  button: {
    flexGrow: 0,
    flexShrink: 0,
    minHeight: 48,
    paddingHorizontal: Spacing.md,
    borderRadius: 12,
    backgroundColor: '#6D28D9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: { color: '#fff', fontWeight: '800' },
  error: { color: '#B91C1C', fontSize: 14, fontWeight: '700', lineHeight: 20 },
  quote: { backgroundColor: '#F5F3FF', borderRadius: 12, padding: 12, gap: 4 },
  quoteTitle: { fontWeight: '800', color: '#5B21B6' },
  quoteLine: { color: '#1E293B', fontSize: 14, lineHeight: 20 },
});
