import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Link, useRouter } from 'expo-router';
import { markAllNotificationsRead, markNotificationRead } from '../../api/notifications';
import { Seo } from '../../components/Seo';
import { WebPage } from '../../components/web/WebShell';
import { useAuth } from '../../contexts/AuthContext';
import { useNotifications } from '../../contexts/NotificationsContext';
import type { Notification } from '../../types/api';
import { showMarkAllNotifications } from '../../utils/notificationList';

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

function BellMark() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" style={{ display: 'block' }}>
      <path
        d="M6.2 9.2a5.8 5.8 0 1 1 11.6 0c0 6.2 2.4 6.6 2.4 8.3H3.8c0-1.7 2.4-2.1 2.4-8.3Z"
        fill="none"
        stroke="#6d28d9"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M10 19.6a2 2 0 0 0 4 0" fill="none" stroke="#6d28d9" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export default function WebNotifications() {
  const router = useRouter();
  const { isLoggedIn, isLoading } = useAuth();
  const { items, loading, error, refresh, setItems } = useNotifications();
  const showMarkAll = showMarkAllNotifications(items);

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
      {isLoading || loading ? <Text style={styles.waiting}>Wczytywanie…</Text> : !isLoggedIn ? (
        <Link href={{ pathname: '/login', params: { next: '/account/notifications' } }} style={styles.login}>
          Zaloguj się
        </Link>
      ) : (
        <View style={styles.list} testID="sessly-notifications">
          {showMarkAll ? (
            <Pressable
              accessibilityRole="button"
              testID="sessly-notifications-mark-all"
              onPress={() => { void markAllNotificationsRead().then(() => refresh()); }}
              style={styles.markAll}
            >
              <Text style={styles.markAllText}>Oznacz wszystkie jako przeczytane</Text>
            </Pressable>
          ) : null}
          {error ? <Text style={styles.error}>{error}</Text> : null}
          {!error && items.length === 0 ? (
            <View style={styles.empty} testID="sessly-notifications-empty">
              <View style={styles.emptyIcon} accessibilityElementsHidden>
                <BellMark />
              </View>
              <Text style={styles.emptyText}>Brak nowych powiadomień.</Text>
            </View>
          ) : null}
          {items.map((item) => (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              onPress={() => { void mark(item); }}
              style={[styles.card, item.read_at ? styles.cardRead : styles.cardUnread]}
            >
              <Text style={styles.cardTitle}>{item.title}</Text>
              {item.body ? <Text style={styles.cardBody}>{item.body}</Text> : null}
            </Pressable>
          ))}
        </View>
      )}
    </WebPage>
  );
}

const styles = StyleSheet.create({
  waiting: { marginTop: 20, fontWeight: '700', color: '#16141f' },
  login: { marginTop: 16, color: '#6d28d9', fontWeight: '800' },
  list: { marginTop: 16, gap: 10, width: '100%', alignSelf: 'stretch' },
  markAll: { alignSelf: 'flex-start', minHeight: 40, justifyContent: 'center' },
  markAllText: { color: '#6d28d9', fontWeight: '800' },
  error: { color: '#9f1239', fontWeight: '700' },
  empty: {
    alignSelf: 'flex-start',
    alignItems: 'flex-start',
    gap: 10,
    maxWidth: 420,
  },
  emptyIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#f3eefe',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: { color: '#5c5670', fontWeight: '600', fontSize: 15, lineHeight: 22 },
  card: {
    alignSelf: 'stretch',
    width: '100%',
    minHeight: 56,
    flexDirection: 'column',
    alignItems: 'stretch',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e6e1f0',
    padding: 14,
    gap: 4,
  },
  cardRead: { backgroundColor: '#fff' },
  cardUnread: { backgroundColor: '#f3eefe' },
  cardTitle: { fontWeight: '800', color: '#16141f' },
  cardBody: { color: '#5c5670', fontWeight: '600' },
});
