import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, View } from 'react-native';
import { validateDiscountCode } from '../../api/payments';
import { formatApiError } from '../../api/errors';
import { discountPresentation, type DiscountQuote } from '../../utils/discountQuote';

type Props = {
  businessId?: string;
  authenticated: boolean;
  onChange: (code: string, quote: DiscountQuote | null, error: string | null) => void;
};

export function DiscountCodeField({ businessId, authenticated, onChange }: Props) {
  const [code, setCode] = useState('');
  const [checking, setChecking] = useState(false);
  const [quote, setQuote] = useState<DiscountQuote | null>(null);
  const [error, setError] = useState<string | null>(null);
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    const trimmed = code.trim();
    if (!trimmed) {
      setQuote(null);
      setError(null);
      setChecking(false);
      onChangeRef.current('', null, null);
      return undefined;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      setChecking(true);
      void validateDiscountCode(trimmed, businessId)
        .then((next) => {
          if (cancelled) return;
          setQuote(next);
          setError(null);
          onChangeRef.current(trimmed, next, null);
        })
        .catch((err) => {
          if (cancelled) return;
          const status = (err as { response?: { status?: number } })?.response?.status;
          if (status === 401) {
            setQuote(null);
            setError(null);
            onChangeRef.current(trimmed, null, null);
            return;
          }
          const message = formatApiError(err, 'Nie udało się sprawdzić kodu rabatowego.');
          setQuote(null);
          setError(message);
          onChangeRef.current(trimmed, null, message);
        })
        .finally(() => {
          if (!cancelled) setChecking(false);
        });
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [businessId, code]);

  const view = quote ? discountPresentation(quote) : null;

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>Masz kod rabatowy?</Text>
      <TextInput
        value={code}
        onChangeText={(value) => setCode(value.toUpperCase())}
        autoCapitalize="characters"
        autoCorrect={false}
        placeholder="WELCOME"
        placeholderTextColor="#94A3B8"
        style={styles.input}
      />
      {checking ? <ActivityIndicator color="#7C3AED" /> : null}
      {!authenticated && code.trim() ? (
        <Text style={styles.hint}>Kod sprawdzimy przy zakładaniu konta. Błędny kod zatrzyma rejestrację.</Text>
      ) : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {view ? (
        <View style={styles.quote}>
          {quote?.description ? <Text style={styles.quoteTitle}>{quote.description}</Text> : null}
          <Text style={styles.quoteLine}>{view.now}</Text>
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
  wrap: { gap: 8, marginBottom: 12 },
  label: { fontSize: 15, fontWeight: '800', color: '#0F172A' },
  input: {
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#fff',
    paddingHorizontal: 14,
    fontSize: 16,
    color: '#0F172A',
  },
  hint: { color: '#64748B', fontSize: 13, lineHeight: 18 },
  error: { color: '#B91C1C', fontSize: 14, fontWeight: '700', lineHeight: 20 },
  quote: { backgroundColor: '#F5F3FF', borderRadius: 12, padding: 12, gap: 4 },
  quoteTitle: { fontWeight: '800', color: '#5B21B6' },
  quoteLine: { color: '#1E293B', fontSize: 14, lineHeight: 20 },
});
