import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Link } from 'expo-router';
import { getUserAppointments } from '../../api/appointments';
import { Seo } from '../../components/Seo';
import { WebPage } from '../../components/web/WebShell';
import { ClientOnly } from '../../components/web/ClientOnly';
import { useAuth } from '../../contexts/AuthContext';
import type { Appointment } from '../../types/api';

const FILTERS = [
  { id: 'all', label: 'Wszystkie' },
  { id: 'upcoming', label: 'Nadchodzące' },
  { id: 'past', label: 'Minione' },
  { id: 'cancelled', label: 'Anulowane' },
] as const;

const MONTHS = ['sty', 'lut', 'mar', 'kwi', 'maj', 'cze', 'lip', 'sie', 'wrz', 'paź', 'lis', 'gru'];

const STATUS: Record<string, { label: string; color: string; bg: string }> = {
  pending: { label: 'Nadchodząca', color: '#6d28d9', bg: '#f3eefe' },
  proposed: { label: 'Propozycja terminu', color: '#6d28d9', bg: '#f3eefe' },
  confirmed: { label: 'Potwierdzona', color: '#6d28d9', bg: '#f3eefe' },
  completed: { label: 'Zakończona', color: '#3d6b54', bg: '#e7f2ec' },
  cancelled: { label: 'Anulowana', color: '#9f3a4a', bg: '#f8e8ea' },
};

function when(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}, ${hours}:${minutes}`;
}

function statusOf(status: string) {
  return STATUS[status] || { label: status, color: '#3d6b54', bg: '#eef1f4' };
}

function CalendarMark() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" style={{ display: 'block', flexShrink: 0 }}>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2" fill="none" stroke="#5c5670" strokeWidth="1.8" />
      <path d="M3.5 10h17M8 3.5v4M16 3.5v4" fill="none" stroke="#5c5670" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export default function WebAppointments() {
  const { isLoggedIn, isLoading } = useAuth();
  const [rows, setRows] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]['id']>('upcoming');

  useEffect(() => {
    if (isLoading) return undefined;
    let alive = true;
    if (!isLoggedIn) {
      void Promise.resolve().then(() => {
        if (alive) setLoading(false);
      });
      return () => { alive = false; };
    }
    void getUserAppointments().then((data) => {
      if (!alive) return;
      setRows(data);
      setError(null);
    }).catch(() => {
      if (alive) setError('Nie udało się wczytać wizyt.');
    }).finally(() => {
      if (alive) setLoading(false);
    });
    return () => { alive = false; };
  }, [isLoading, isLoggedIn]);

  const visible = useMemo(() => {
    return rows.filter((item) => {
      if (filter === 'cancelled') return item.status === 'cancelled';
      if (filter === 'past') return item.status === 'completed';
      if (filter === 'upcoming') return item.status === 'pending' || item.status === 'confirmed' || item.status === 'proposed';
      return true;
    });
  }, [filter, rows]);

  return (
    <ClientOnly>
    <WebPage title="Wizyty" lede="Terminy, które masz umówione w salonach.">
      <Seo title="Wizyty" description="Twoje wizyty w Sessly." path="/appointments" noindex />
      {isLoading || loading ? <ActivityIndicator color="#6d28d9" style={{ marginTop: 28 }} /> : !isLoggedIn ? (
        <Link href={{ pathname: '/login', params: { next: '/appointments' } }} style={{ marginTop: 16, color: '#6d28d9', fontWeight: '800' }}>
          Zaloguj się, aby zobaczyć wizyty
        </Link>
      ) : (
        <View style={styles.list} testID="sessly-appointments">
          <View style={styles.filters} testID="sessly-appointment-filters">
            {FILTERS.map((item) => {
              const on = filter === item.id;
              return (
                <Pressable
                  key={item.id}
                  accessibilityRole="button"
                  onPress={() => setFilter(item.id)}
                  style={[styles.chip, on && styles.chipOn]}
                >
                  <Text style={[styles.chipText, on && styles.chipTextOn]}>{item.label}</Text>
                </Pressable>
              );
            })}
          </View>
          {error ? <Text style={styles.error}>{error}</Text> : null}
          {visible.length === 0 ? (
            <Text style={styles.empty}>Brak wizyt w tym widoku.</Text>
          ) : visible.map((item) => {
            const tone = statusOf(item.status);
            return (
              <Link
                key={item.id}
                href={`/appointment/${item.id}` as never}
                style={styles.card}
                testID="sessly-appointment-card"
              >
                <View style={styles.top}>
                  <Text style={styles.name} numberOfLines={2} testID="sessly-appointment-name">
                    {item.business_name || 'Salon'}
                  </Text>
                  <View style={[styles.pill, { backgroundColor: tone.bg }]}>
                    <Text style={[styles.pillText, { color: tone.color }]}>{tone.label}</Text>
                  </View>
                </View>
                <Text style={styles.service} numberOfLines={2} testID="sessly-appointment-service">
                  {item.service?.name || 'Usługa'}
                </Text>
                <View style={styles.when}>
                  <CalendarMark />
                  <Text style={styles.whenText} testID="sessly-appointment-when">{when(item.start)}</Text>
                </View>
              </Link>
            );
          })}
        </View>
      )}
    </WebPage>
    </ClientOnly>
  );
}

const styles = StyleSheet.create({
  list: { marginTop: 10, gap: 12, width: '100%', maxWidth: 720, alignSelf: 'center' },
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    position: 'sticky',
    top: 65,
    zIndex: 5,
    backgroundColor: '#f5f3f8',
    paddingTop: 8,
    paddingBottom: 8,
  },
  chip: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: 999,
    justifyContent: 'center',
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e6e1f0',
  },
  chipOn: { backgroundColor: '#6d28d9', borderColor: '#6d28d9' },
  chipText: { fontWeight: '800', color: '#16141f' },
  chipTextOn: { color: '#fff' },
  error: { color: '#9f1239', fontWeight: '700' },
  empty: { color: '#3f3a4c', fontWeight: '600' },
  card: {
    alignSelf: 'stretch',
    width: '100%',
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e6e1f0',
    padding: 16,
    gap: 6,
    flexDirection: 'column',
  },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, width: '100%' },
  name: { flex: 1, minWidth: 0, fontWeight: '800', fontSize: 17, lineHeight: 22, color: '#16141f' },
  pill: { flexShrink: 0, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, marginTop: 1 },
  pillText: { fontWeight: '800', fontSize: 13 },
  service: { color: '#5c5670', fontWeight: '600', fontSize: 15, lineHeight: 21 },
  when: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  whenText: { color: '#3f3a4c', fontWeight: '700', fontSize: 14 },
});
