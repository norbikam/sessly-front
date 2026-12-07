import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { goBackToApp } from '../../utils/navigation';
import Colors from '../../constants/Colors';
import { Seo } from '../../components/Seo';
import { listHealthConsents, withdrawHealthConsent, type HealthConsentRow } from '../../api/compliance';
import { visitPhone, type MustCancelVisit } from '../../utils/healthConsent';
import { formatApiError } from '../../api/errors';
import { notify } from '../../utils/notify';
import { useAuth } from '../../contexts/AuthContext';
import { pageFill } from '@/constants/webPaper';

export default function PrivacyConsentsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [rows, setRows] = useState<HealthConsentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [withdrawOpen, setWithdrawOpen] = useState(false);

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

  const active = rows.filter((row) => row.active === true && !row.withdrawn_at);
  const last = active.map((row) => row.granted_at).filter(Boolean).sort().at(-1);

  const formatWhen = (value?: string | null) => {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return new Intl.DateTimeFormat('pl-PL', {
      day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Warsaw',
    }).format(date);
  };

  const withdraw = async (cancelUpcoming: boolean) => {
    try {
      const result = await withdrawHealthConsent(cancelUpcoming);
      const blocked = result.must_cancel_at_business || [];
      const when = new Intl.DateTimeFormat('pl-PL', {
        day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Warsaw',
      }).format(new Date());
      let extra = '';
      if (blocked.length) {
        const phone = visitPhone(blocked[0] || {});
        extra = `\n\nWizyty ${blocked.map((item: MustCancelVisit) => `${item.business_name || 'placówka'}, ${formatWhen(item.start)}`).join('; ')} odwołaj bezpośrednio w placówce${phone ? `: ${phone}` : ''}.`;
      }
      notify('Zgoda wycofana', `Zgoda została wycofana ${when}. Wysłaliśmy potwierdzenie na ${user?.email || 'Twój e-mail'}.${extra}`);
      await load();
    } catch (err) {
      notify('Błąd', formatApiError(err, 'Nie udało się wycofać zgody.'));
    }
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
        <Text style={styles.body}>
          Sessly używa wyłącznie niezbędnej pamięci przeglądarki — do utrzymania logowania, zapamiętania języka i ochrony przed nadużyciami. Nie używamy cookies analitycznych ani reklamowych. Mapa jest pobierana z serwerów OpenStreetMap.
        </Text>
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
              Udzielona przy rezerwacjach: {active.map((row) => `${row.business_name || 'placówka'}${row.appointment_start ? `, ${formatWhen(row.appointment_start)}` : ''}`).join('; ')}. Ostatnio: {formatWhen(last)}.
            </Text>
            <Text style={styles.body}>
              Na podstawie tej zgody obsługujemy Twoje rezerwacje medyczne w aplikacji: przekazujemy je placówce, wysyłamy przypomnienia i pokazujemy historię wizyt.
            </Text>
            <TouchableOpacity style={styles.button} onPress={() => setWithdrawOpen(true)}>
              <Text style={styles.buttonText}>Wycofaj zgodę</Text>
            </TouchableOpacity>
            <Modal visible={withdrawOpen} transparent animationType="fade" onRequestClose={() => setWithdrawOpen(false)}>
              <View style={styles.modalBackdrop}>
                <View style={styles.modalCard}>
                  <Text style={styles.heading}>Wycofać zgodę na dane o zdrowiu?</Text>
                  <Text style={styles.body}>
                    Po wycofaniu przestaniemy wysyłać przypomnienia o wizytach medycznych, usuniemy je z historii Twojego konta, a nasze dane o nich usuniemy lub zanonimizujemy w ciągu 30 dni. Zachowamy tylko potwierdzenie udzielenia i wycofania zgody. Nadchodzące wizyty zostają w kalendarzu placówki. Zamknięcie tego okna niczego nie zmienia.
                  </Text>
                  <TouchableOpacity style={styles.button} onPress={() => { setWithdrawOpen(false); void withdraw(true); }}>
                    <Text style={styles.buttonText}>Odwołaj nadchodzące wizyty i wycofaj zgodę</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.secondary} onPress={() => { setWithdrawOpen(false); void withdraw(false); }}>
                    <Text style={styles.secondaryText}>Tylko wycofaj zgodę</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.secondary} onPress={() => setWithdrawOpen(false)}>
                    <Text style={styles.secondaryText}>Anuluj</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </Modal>
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: pageFill('#F8FAFC') },
  header: { flexDirection: 'row', alignItems: 'center', padding: 16, paddingTop: 48, backgroundColor: '#fff' },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 20, fontWeight: '800', color: '#0F172A' },
  content: { padding: 20, gap: 12 },
  heading: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
  body: { fontSize: 15, lineHeight: 22, color: '#334155' },
  error: { color: '#B91C1C', fontWeight: '700' },
  button: { minHeight: 48, borderRadius: 12, backgroundColor: '#B91C1C', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  buttonText: { color: '#fff', fontWeight: '800', textAlign: 'center' },
  secondary: { minHeight: 48, borderRadius: 12, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  secondaryText: { color: '#334155', fontWeight: '800', textAlign: 'center' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', justifyContent: 'center', padding: 16 },
  modalCard: { backgroundColor: '#fff', borderRadius: 16, padding: 16, gap: 10, width: '100%', maxWidth: 520, alignSelf: 'center' },
});
