import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { Link } from 'expo-router';
import { getUserAppointments } from '../../api/appointments';
import { Seo } from '../../components/Seo';
import { WebPage } from '../../components/web/WebShell';
import { useAuth } from '../../contexts/AuthContext';
import type { Appointment } from '../../types/api';

const FILTERS = [
  { id: 'upcoming', label: 'Nadchodzące' },
  { id: 'past', label: 'Minione' },
  { id: 'cancelled', label: 'Anulowane' },
  { id: 'all', label: 'Wszystkie' },
] as const;

const STATUS: Record<string, string> = {
  pending: 'Oczekuje',
  proposed: 'Propozycja terminu',
  confirmed: 'Potwierdzona',
  cancelled: 'Anulowana',
  completed: 'Zakończona',
};

function when(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('pl-PL', { dateStyle: 'medium', timeStyle: 'short' });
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
    <WebPage title="Wizyty" lede="Terminy, które masz umówione w salonach.">
      <Seo title="Wizyty" description="Twoje wizyty w Sessly." path="/appointments" noindex />
      {isLoading || loading ? <ActivityIndicator color="#6d28d9" style={{ marginTop: 28 }} /> : !isLoggedIn ? (
        <Link href={{ pathname: '/login', params: { next: '/appointments' } }} style={{ marginTop: 16, color: '#6d28d9', fontWeight: '800' }}>
          Zaloguj się, aby zobaczyć wizyty
        </Link>
      ) : (
        <View style={{ marginTop: 18, gap: 12, width: '100%', maxWidth: 720, alignSelf: 'center' }} testID="sessly-appointments">
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {FILTERS.map((item) => (
              <Pressable
                key={item.id}
                onPress={() => setFilter(item.id)}
                style={{
                  minHeight: 40,
                  paddingHorizontal: 12,
                  borderRadius: 999,
                  justifyContent: 'center',
                  backgroundColor: filter === item.id ? '#6d28d9' : '#fff',
                  borderWidth: 1,
                  borderColor: filter === item.id ? '#6d28d9' : '#e6e1f0',
                }}
              >
                <Text style={{ fontWeight: '800', color: filter === item.id ? '#fff' : '#16141f' }}>{item.label}</Text>
              </Pressable>
            ))}
          </View>
          {error ? <Text style={{ color: '#9f1239', fontWeight: '700' }}>{error}</Text> : null}
          {visible.length === 0 ? (
            <Text style={{ color: '#3f3a4c', fontWeight: '600' }}>Brak wizyt w tym widoku.</Text>
          ) : visible.map((item) => (
            <Link
              key={item.id}
              href={`/appointment/${item.id}` as never}
              style={{
                alignSelf: 'stretch',
                width: '100%',
                backgroundColor: '#fff',
                borderRadius: 16,
                borderWidth: 1,
                borderColor: '#e6e1f0',
                padding: 16,
                gap: 4,
              }}
            >
              <Text style={{ fontWeight: '800', fontSize: 17, color: '#16141f' }}>
                {item.business_name || 'Salon'}
              </Text>
              <Text style={{ color: '#3f3a4c', fontWeight: '600' }}>
                {item.service?.name || 'Usługa'} · {when(item.start)}
              </Text>
              <Text style={{ color: '#6d28d9', fontWeight: '800', marginTop: 4 }}>
                {STATUS[item.status] || item.status}
              </Text>
            </Link>
          ))}
        </View>
      )}
    </WebPage>
  );
}
