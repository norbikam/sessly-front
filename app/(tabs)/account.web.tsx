import { Link } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { RemoteImage as Image } from '../../components/RemoteImage';
import { Seo } from '../../components/Seo';
import { WebPage } from '../../components/web/WebShell';
import { useAuth } from '../../contexts/AuthContext';

const LINKS = [
  { href: '/account/edit-profile', label: 'Edytuj profil', note: 'Imię, zdjęcie i dane kontaktowe' },
  { href: '/account/change-password', label: 'Hasło', note: 'Zmień hasło logowania' },
  { href: '/account/notifications', label: 'Powiadomienia', note: 'Przypomnienia i wiadomości' },
  { href: '/account/preferences', label: 'Ustawienia', note: 'Język, waluta i zgody' },
  { href: '/account/following', label: 'Obserwowane', note: 'Salony, których aktualności dostajesz' },
  { href: '/account/privacy', label: 'Prywatność', note: 'Eksport i widoczność danych' },
  { href: '/account/support', label: 'Pomoc', note: 'Kontakt z Sessly' },
  { href: '/account/legal', label: 'Dokumenty', note: 'Regulamin i polityka prywatności' },
  { href: '/account/delete-account', label: 'Usuń konto', note: 'Trwałe zamknięcie konta' },
];

export default function WebAccount() {
  const { user, isLoading, logout } = useAuth();
  const name = [user?.first_name, user?.last_name].filter(Boolean).join(' ') || user?.username || 'Twoje konto';
  const team = user?.role === 'business_owner' || user?.role === 'staff';

  return (
    <WebPage title="Konto" lede="Profil, ustawienia i dokumenty w jednym miejscu.">
      <Seo title="Konto" description="Twoje konto Sessly." path="/account" noindex />
      {isLoading ? <Text style={{ marginTop: 20, fontWeight: '700' }}>Sprawdzanie sesji…</Text> : !user ? (
        <Link href={{ pathname: '/login', params: { next: '/account' } }} style={{ marginTop: 16, color: '#6d28d9', fontWeight: '800' }}>
          Zaloguj się
        </Link>
      ) : (
        <View style={{ marginTop: 18, gap: 12, maxWidth: 720 }}>
          <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center', backgroundColor: '#fff', borderRadius: 18, borderWidth: 1, borderColor: '#e6e1f0', padding: 16 }}>
            {user.avatar_url ? (
              <Image source={{ uri: user.avatar_url }} style={{ width: 64, height: 64, borderRadius: 18 }} contentFit="cover" />
            ) : (
              <View style={{ width: 64, height: 64, borderRadius: 18, backgroundColor: '#f3eefe', alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontSize: 24, fontWeight: '800', color: '#6d28d9' }}>{(name[0] || '?').toUpperCase()}</Text>
              </View>
            )}
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 20, fontWeight: '800', color: '#16141f' }}>{name}</Text>
              <Text style={{ color: '#3f3a4c', fontWeight: '600', marginTop: 2 }}>{user.email || user.username}</Text>
            </View>
          </View>
          {team ? (
            <Link href={(user.role === 'staff' ? '/business/staff-home' : '/business') as never}>
              <View style={rowStyle}>
                <Text style={labelStyle}>Panel salonu</Text>
                <Text style={noteStyle}>Grafik, usługi i profil firmy</Text>
              </View>
            </Link>
          ) : null}
          {user.role === 'business_owner' ? (
            <Link href="/business/subscription">
              <View style={rowStyle}>
                <Text style={labelStyle}>Subskrypcja</Text>
                <Text style={noteStyle}>Plan i płatność za miejsca</Text>
              </View>
            </Link>
          ) : null}
          {LINKS.map((item) => (
            <Link key={item.href} href={item.href as never}>
              <View style={rowStyle}>
                <Text style={labelStyle}>{item.label}</Text>
                <Text style={noteStyle}>{item.note}</Text>
              </View>
            </Link>
          ))}
          <Pressable
            onPress={() => { void logout().then(() => { if (typeof window !== 'undefined') window.location.assign('/'); }); }}
            accessibilityRole="button"
          >
            <View style={rowStyle}>
              <Text style={{ ...labelStyle, color: '#9f1239' }}>Wyloguj się</Text>
            </View>
          </Pressable>
        </View>
      )}
    </WebPage>
  );
}

const rowStyle = {
  backgroundColor: '#fff',
  borderRadius: 16,
  borderWidth: 1,
  borderColor: '#e6e1f0',
  paddingHorizontal: 16,
  paddingVertical: 14,
  gap: 2,
  flexDirection: 'column',
} as const;

const labelStyle = { fontWeight: '800' as const, fontSize: 16, color: '#16141f' };
const noteStyle = { color: '#3f3a4c', fontWeight: '600' as const, fontSize: 14 };
