import { Pressable, Text, View } from 'react-native';
import { Link, useRouter } from 'expo-router';
import { markAllNotificationsRead, markNotificationRead } from '../../api/notifications';
import { Seo } from '../../components/Seo';
import { WebPage } from '../../components/web/WebShell';
import { useAuth } from '../../contexts/AuthContext';
import { useNotifications } from '../../contexts/NotificationsContext';
import type { Notification } from '../../types/api';

function openItem(router: ReturnType<typeof useRouter>, item: Notification) {
  if (item.kind === 'promotion' && (item.business_slug || item.business_id)) {
    router.push({ pathname: '/business/[id]', params: { id: item.business_slug || String(item.business_id) } } as never);
    return;
  }
  if (item.kind === 'appointment_new' || item.kind === 'appointment_cancelled') {
    router.push('/business/schedule' as never);
    return;
  }
  router.push('/appointments' as never);
}

export default function WebNotifications() {
  const router = useRouter();
  const { isLoggedIn, isLoading } = useAuth();
  const { items, loading, error, refresh, setItems } = useNotifications();

  const mark = async (item: Notification) => {
    if (!item.read_at) {
      await markNotificationRead(item.id);
      setItems((current) => current.map((row) => row.id === item.id ? { ...row, read_at: new Date().toISOString() } : row));
    }
    openItem(router, item);
  };

  return (
    <WebPage title="Powiadomienia" lede="Przypomnienia o wizytach i wiadomości od salonów.">
      <Seo title="Powiadomienia" description="Powiadomienia konta Sessly." path="/account/notifications" noindex />
      {isLoading || loading ? <Text style={{ marginTop: 20, fontWeight: '700' }}>Wczytywanie…</Text> : !isLoggedIn ? (
        <Link href={{ pathname: '/login', params: { next: '/account/notifications' } }} style={{ marginTop: 16, color: '#6d28d9', fontWeight: '800' }}>
          Zaloguj się
        </Link>
      ) : (
        <View style={{ marginTop: 16, gap: 10, width: '100%', maxWidth: 720, alignSelf: 'center' }} testID="sessly-notifications">
          <Pressable
            onPress={() => { void markAllNotificationsRead().then(() => refresh()); }}
            style={{ alignSelf: 'flex-start', minHeight: 40, justifyContent: 'center' }}
          >
            <Text style={{ color: '#6d28d9', fontWeight: '800' }}>Oznacz wszystkie jako przeczytane</Text>
          </Pressable>
          {error ? <Text style={{ color: '#9f1239', fontWeight: '700' }}>{error}</Text> : null}
          {items.length === 0 ? <Text style={{ color: '#3f3a4c', fontWeight: '600' }}>Brak nowych powiadomień.</Text> : null}
          {items.map((item) => (
            <Pressable
              key={item.id}
              onPress={() => { void mark(item); }}
              style={{
                alignSelf: 'stretch',
                width: '100%',
                minHeight: 56,
                flexDirection: 'column',
                alignItems: 'stretch',
                backgroundColor: item.read_at ? '#fff' : '#f3eefe',
                borderRadius: 16,
                borderWidth: 1,
                borderColor: '#e6e1f0',
                padding: 14,
                gap: 4,
              }}
            >
              <Text style={{ fontWeight: '800', color: '#16141f' }}>{item.title}</Text>
              {item.body ? <Text style={{ color: '#5c5670', fontWeight: '600' }}>{item.body}</Text> : null}
            </Pressable>
          ))}
        </View>
      )}
    </WebPage>
  );
}
