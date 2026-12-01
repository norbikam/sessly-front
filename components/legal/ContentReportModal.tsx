import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { REPORT_EXPLANATION_MIN, REPORT_REASONS, type ReportReason, type ReportTargetType } from '../../constants/legalVersions';
import { submitContentReport } from '../../api/compliance';
import { formatApiError } from '../../api/errors';

type Props = {
  visible: boolean;
  targetType: ReportTargetType;
  targetId: string;
  targetLabel: string;
  defaultEmail?: string;
  onClose: () => void;
};

export function ContentReportModal({
  visible,
  targetType,
  targetId,
  targetLabel,
  defaultEmail,
  onClose,
}: Props) {
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [explanation, setExplanation] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState(defaultEmail || '');
  const [goodFaith, setGoodFaith] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reportId, setReportId] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const reset = () => {
    setReason(null);
    setExplanation('');
    setName('');
    setEmail(defaultEmail || '');
    setGoodFaith(false);
    setError(null);
    setReportId(null);
  };

  const send = async () => {
    if (!reason) {
      setError('Wybierz powód zgłoszenia.');
      return;
    }
    if (explanation.trim().length < REPORT_EXPLANATION_MIN) {
      setError('Opis musi mieć co najmniej 20 znaków.');
      return;
    }
    if (!name.trim() || !email.includes('@')) {
      setError('Podaj imię i nazwisko oraz adres e-mail.');
      return;
    }
    if (!goodFaith) {
      setError('Zaznacz oświadczenie dobrej wiary.');
      return;
    }
    try {
      setSending(true);
      setError(null);
      const result = await submitContentReport({
        target_type: targetType,
        target_id: targetId,
        reason,
        explanation: explanation.trim(),
        reporter_name: name.trim(),
        reporter_email: email.trim(),
      });
      setReportId(result.id || '—');
    } catch (err) {
      setError(formatApiError(err, 'Nie udało się wysłać zgłoszenia.'));
    } finally {
      setSending(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <ScrollView contentContainerStyle={styles.content}>
            {reportId ? (
              <>
                <Text style={styles.title}>Dziękujemy, otrzymaliśmy zgłoszenie nr {reportId}.</Text>
                <Text style={styles.body}>
                  Rozpatrzymy je bez zbędnej zwłoki, w sposób obiektywny, a o decyzji poinformujemy Cię e-mailem. Do czasu decyzji treść może pozostać widoczna. Nadużywanie zgłoszeń może skutkować ograniczeniem możliwości ich składania (§ 32 ust. 3 Regulaminu).
                </Text>
              </>
            ) : (
              <>
                <Text style={styles.title}>Dlaczego zgłaszasz tę treść?</Text>
                <Text style={styles.meta}>Zgłaszana treść: {targetLabel}</Text>
                {REPORT_REASONS.map((item) => (
                  <Pressable key={item.id} style={styles.reason} onPress={() => setReason(item.id)}>
                    <View style={[styles.radio, reason === item.id && styles.radioOn]} />
                    <Text style={styles.reasonText}>{item.label}</Text>
                  </Pressable>
                ))}
                <Text style={styles.label}>Opisz, dlaczego ta treść narusza prawo lub Regulamin (wymagane, min. 20 znaków)</Text>
                <TextInput
                  value={explanation}
                  onChangeText={setExplanation}
                  multiline
                  style={styles.input}
                />
                <Text style={styles.label}>Twoje imię i nazwisko lub nazwa (wymagane)</Text>
                <TextInput value={name} onChangeText={setName} style={styles.input} />
                <Text style={styles.label}>Adres e-mail (wymagane, prześlemy na niego potwierdzenie i decyzję)</Text>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  style={styles.input}
                />
                <Text style={styles.note}>
                  Jeżeli zgłaszasz treść, która może stanowić przestępstwo związane z wykorzystywaniem seksualnym dzieci, możesz pominąć dane osobowe — napisz wtedy bezpośrednio na support@sessly.pl.
                </Text>
                <Pressable style={styles.reason} onPress={() => setGoodFaith((value) => !value)}>
                  <View style={[styles.radio, goodFaith && styles.radioOn]} />
                  <Text style={styles.reasonText}>
                    Oświadczam w dobrej wierze, że informacje i twierdzenia zawarte w zgłoszeniu są prawidłowe i kompletne.
                  </Text>
                </Pressable>
                {error ? <Text style={styles.error}>{error}</Text> : null}
              </>
            )}
          </ScrollView>
          <View style={styles.actions}>
            <Pressable style={styles.secondary} onPress={() => { reset(); onClose(); }}>
              <Text style={styles.secondaryText}>{reportId ? 'Zamknij' : 'Anuluj'}</Text>
            </Pressable>
            {reportId ? null : (
              <Pressable style={styles.primary} onPress={() => void send()} disabled={sending}>
                <Text style={styles.primaryText}>{sending ? 'Wysyłanie…' : 'Wyślij zgłoszenie'}</Text>
              </Pressable>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', justifyContent: 'center', alignItems: 'center', padding: 16 },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '92%',
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  content: { padding: 20, gap: 8 },
  title: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
  body: { fontSize: 15, lineHeight: 22, color: '#334155' },
  meta: { color: '#64748B', fontSize: 13 },
  reason: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', minHeight: 44, paddingVertical: 6 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: '#CBD5E1', marginTop: 2 },
  radioOn: { borderColor: '#7C3AED', backgroundColor: '#7C3AED' },
  reasonText: { flex: 1, color: '#1E293B', fontSize: 14, lineHeight: 20 },
  label: { marginTop: 8, fontWeight: '800', color: '#0F172A', fontSize: 13 },
  input: {
    borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 12, minHeight: 48, padding: 12, fontSize: 15, color: '#0F172A',
  },
  note: { color: '#64748B', fontSize: 12, lineHeight: 18 },
  error: { color: '#B91C1C', fontWeight: '700' },
  actions: { flexDirection: 'row', gap: 10, padding: 16 },
  primary: { flex: 1, minHeight: 48, borderRadius: 12, backgroundColor: '#7C3AED', alignItems: 'center', justifyContent: 'center' },
  primaryText: { color: '#fff', fontWeight: '800' },
  secondary: { flex: 1, minHeight: 48, borderRadius: 12, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' },
  secondaryText: { color: '#334155', fontWeight: '800' },
});
