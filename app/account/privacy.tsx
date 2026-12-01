import React, { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { goBackToApp } from '../../utils/navigation';
import Colors from '../../constants/Colors';
import { Seo } from '../../components/Seo';
import { listHealthConsents, withdrawHealthConsent, type HealthConsentRow } from '../../api/compliance';
import { formatApiError } from '../../api/errors';
import { confirm, notify } from '../../utils/notify';
import { useAuth } from '../../contexts/AuthContext';

export default function PrivacyConsentsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [rows, setRows] = useState<HealthConsentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      setRows(await listHealthConsents());
    } catch (err) {
      setError(formatApiError(err, 'Nie udało się pobrać zgód.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  const active = rows.filter((row) => row.active !== false && !row.withdrawn_at);
  const last = active.map((row) => row.granted_at).filter(Boolean).sort().at(-1);

  const withdraw = async (cancelUpcoming: boolean) => {
    try {
      const result = await withdrawHealthConsent(cancelUpcoming);
      const blocked = result.must_cancel_at_business || [];
      const when = new Date().toLocaleString('pl-PL');
      let extra = '';
      if (blocked.length) {
        extra = `\n\nWizyty ${blocked.map((item) => `${item.business_name || 'placówka'} ${item.start || ''}`.trim()).join(', ')} odwołaj bezpośrednio w placówce${blocked[0]?.phone ? `: ${blocked[0].phone}` : ''}.`;
      }
      notify('Zgoda wycofana', `Zgoda została wycofana ${when}. Wysłaliśmy potwierdzenie na ${user?.email || 'Twój e-mail'}.${extra}`);
      await load();
    } catch (err) {
      notify('Błąd', formatApiError(err, 'Nie udało się wycofać zgody.'));
    }
  };

  const askWithdraw = async () => {
    const upcoming = active.length;
    const accepted = await confirm({
      title: 'Wycofać zgodę na dane o zdrowiu?',
      message: `Po wycofaniu: przestaniemy wysyłać przypomnienia o wizytach medycznych, usuniemy je z historii Twojego konta, a nasze dane o nich usuniemy lub zanonimizujemy w ciągu 30 dni. Zachowamy tylko potwierdzenie udzielenia i wycofania zgody.\n\nMasz ${upcoming} nadchodzących wizyt medycznych. Pozostaną one w kalendarzu placówki — placówka przetwarza je jako odrębny administrator. Jeśli nie zamierzasz z nich skorzystać, odwołaj je.`,
      confirmText: 'Tylko wycofaj zgodę',
      cancelText: 'Anuluj',
      destructive: true,
    });
    if (!accepted) return;
    const alsoCancel = await confirm({
      title: 'Odwołać nadchodzące wizyty?',
      message: 'Odwołamy tylko wizyty, które da się odwołać w Sessly (do 24 h przed terminem). Pozostałe odwołasz w placówce.',
      confirmText: 'Odwołaj nadchodzące wizyty i wycofaj zgodę',
      cancelText: 'Tylko wycofaj zgodę',
    });
    await withdraw(alsoCancel);
  };

  return (
    <View style={styles.container}>
      <Seo title="Prywatność" noindex />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => goBackToApp(router, '/(tabs)/account')} style={styles.back}>
          <Ionicons name="arrow-back" size={24} color={Colors.light.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Prywatność</Text>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.heading}>Zgoda na dane o zdrowiu (rezerwacje medyczne)</Text>
        {loading ? <ActivityIndicator color={Colors.light.accent} /> : null}
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {!loading && active.length === 0 ? (
          <Text style={styles.body}>
            Nie udzieliłeś(-aś) zgody na dane o zdrowiu. Poprosimy o nią przy najbliższej rezerwacji w kategorii „Lekarz” lub „Medycyna estetyczna”.
          </Text>
        ) : null}
        {active.length > 0 ? (
          <>
            <Text style={styles.body}>
              Udzielona przy rezerwacjach: {active.map((row) => `${row.business_name || 'placówka'}${row.appointment_start ? `, ${row.appointment_start}` : ''}`).join('; ')}. Ostatnio: {last || '—'}.
            </Text>
            <Text style={styles.body}>
              Na podstawie tej zgody obsługujemy Twoje rezerwacje medyczne w aplikacji: przekazujemy je placówce, wysyłamy przypomnienia i pokazujemy historię wizyt.
            </Text>
            <TouchableOpacity style={styles.button} onPress={() => void askWithdraw()}>
              <Text style={styles.buttonText}>Wycofaj zgodę</Text>
            </TouchableOpacity>
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: { flexDirection: 'row', alignItems: 'center', padding: 16, paddingTop: 48, backgroundColor: '#fff' },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 20, fontWeight: '800', color: '#0F172A' },
  content: { padding: 20, gap: 12 },
  heading: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
  body: { fontSize: 15, lineHeight: 22, color: '#334155' },
  error: { color: '#B91C1C', fontWeight: '700' },
  button: { minHeight: 48, borderRadius: 12, backgroundColor: '#B91C1C', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  buttonText: { color: '#fff', fontWeight: '800' },
});
