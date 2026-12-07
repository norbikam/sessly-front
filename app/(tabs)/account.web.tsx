import { Link, useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { RemoteImage as Image } from '../../components/RemoteImage';
import { Seo } from '../../components/Seo';
import { WebPage } from '../../components/web/WebShell';
import { useAuth } from '../../contexts/AuthContext';
import { useLocale } from '../../contexts/LocaleContext';
import { confirm } from '../../utils/feedback';
import { copy } from '../../web-landing/locale';

type Row = { href: string; label: string; note: string };

function SettingsGroup({ title, rows }: { title: string; rows: Row[] }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.group} testID="sessly-settings-group">
        {rows.map((item, index) => (
          <Link key={item.href} href={item.href as never} style={styles.link}>
            <View
              style={[styles.row, index < rows.length - 1 && styles.rowBorder]}
              testID="sessly-settings-row"
            >
              <View style={styles.copy}>
                <Text style={styles.label}>{item.label}</Text>
                <Text style={styles.note}>{item.note}</Text>
              </View>
              <Text style={styles.chevron} accessibilityElementsHidden>›</Text>
            </View>
          </Link>
        ))}
      </View>
    </View>
  );
}

export default function WebAccount() {
  const router = useRouter();
  const { user, isLoading, logout } = useAuth();
  const { language } = useLocale();
  const text = (key: string) => copy(language, key);
  const accountBase: Row[] = [
    { href: '/account/edit-profile', label: text('account.edit'), note: text('account.editNote') },
    { href: '/account/change-password', label: text('account.password'), note: text('account.passwordNote') },
  ];
  const preferences: Row[] = [
    { href: '/account/notifications', label: text('account.notifications'), note: text('account.notificationsNote') },
    { href: '/account/preferences', label: text('account.settings'), note: text('account.settingsNote') },
    { href: '/account/following', label: text('account.following'), note: text('account.followingNote') },
  ];
  const privacy: Row[] = [
    { href: '/account/privacy', label: text('account.privacy'), note: text('account.privacyNote') },
    { href: '/account/support', label: text('account.help'), note: text('account.helpNote') },
    { href: '/account/legal', label: text('account.docs'), note: text('account.docsNote') },
  ];
  const name = [user?.first_name, user?.last_name].filter(Boolean).join(' ') || user?.username || text('account.title');
  const team = user?.role === 'business_owner' || user?.role === 'staff';
  const accountRows = [...accountBase];
  if (team) {
    accountRows.push({
      href: user?.role === 'staff' ? '/business/staff-home' : '/business',
      label: text('account.panel'),
      note: text('account.panelNote'),
    });
  }
  if (user?.role === 'business_owner') {
    accountRows.push({
      href: '/business/subscription',
      label: text('account.subscription'),
      note: text('account.subscriptionNote'),
    });
  }

  return (
    <WebPage title={text('account.title')} lede={text('account.lede')}>
      <Seo title="Konto" description="Twoje konto Sessly." path="/account" noindex />
      {isLoading ? <Text style={styles.waiting}>{text('account.checking')}</Text> : !user ? (
        <Link href={{ pathname: '/login', params: { next: '/account' } }} style={styles.login}>
          {text('account.signIn')}
        </Link>
      ) : (
        <View style={styles.stack} testID="sessly-settings">
          <View style={styles.profile}>
            {user.avatar_url ? (
              <Image source={{ uri: user.avatar_url }} style={styles.avatar} contentFit="cover" />
            ) : (
              <View style={styles.avatarFallback}>
                <Text style={styles.avatarLetter}>{(name[0] || '?').toUpperCase()}</Text>
              </View>
            )}
            <View style={styles.profileCopy}>
              <Text style={styles.name}>{name}</Text>
              <Text style={styles.email}>{user.email || user.username}</Text>
            </View>
          </View>
          <SettingsGroup title={text('account.sectionAccount')} rows={accountRows} />
          <SettingsGroup title={text('account.sectionPrefs')} rows={preferences} />
          <SettingsGroup title={text('account.sectionPrivacy')} rows={privacy} />
          <Pressable
            onPress={() => { void logout().then(() => { if (typeof window !== 'undefined') window.location.assign('/'); }); }}
            accessibilityRole="button"
            style={({ pressed }) => [styles.logout, pressed && styles.logoutPressed]}
          >
            <Text style={styles.logoutText}>{text('account.signOut')}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              void confirm({
                title: text('account.deleteTitle'),
                message: text('account.deleteBody'),
                confirmText: text('account.deleteContinue'),
                cancelText: text('account.deleteCancel'),
                destructive: true,
              }).then((accepted) => {
                if (accepted) router.push('/account/delete-account' as never);
              });
            }}
            style={styles.deleteLink}
          >
            <Text style={styles.deleteText}>{text('account.delete')}</Text>
          </Pressable>
        </View>
      )}
    </WebPage>
  );
}

const styles = StyleSheet.create({
  waiting: { marginTop: 20, fontWeight: '700', color: '#16141f' },
  login: { marginTop: 16, color: '#6d28d9', fontWeight: '800' },
  stack: { marginTop: 18, width: '100%', maxWidth: 640, alignSelf: 'center', gap: 8 },
  profile: {
    flexDirection: 'row',
    gap: 14,
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#e6e1f0',
    padding: 16,
    marginBottom: 8,
  },
  avatar: { width: 64, height: 64, borderRadius: 18 },
  avatarFallback: {
    width: 64,
    height: 64,
    borderRadius: 18,
    backgroundColor: '#f3eefe',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: { fontSize: 24, fontWeight: '800', color: '#6d28d9' },
  profileCopy: { flex: 1, minWidth: 0 },
  name: { fontSize: 20, fontWeight: '800', color: '#16141f' },
  email: { color: '#3f3a4c', fontWeight: '600', marginTop: 2 },
  section: { gap: 8 },
  sectionTitle: {
    marginTop: 10,
    marginLeft: 4,
    fontSize: 13,
    fontWeight: '800',
    color: '#5c5670',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  group: {
    backgroundColor: '#fff',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#e6e1f0',
    overflow: 'hidden',
  },
  link: { alignSelf: 'stretch', width: '100%' },
  row: {
    width: '100%',
    minHeight: 56,
    paddingHorizontal: 16,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: '#efeaf6' },
  copy: { flex: 1, minWidth: 0, gap: 2 },
  label: { fontWeight: '800', fontSize: 16, color: '#16141f' },
  note: { color: '#5c5670', fontWeight: '600', fontSize: 13 },
  chevron: { color: '#8b849c', fontSize: 22, fontWeight: '600', lineHeight: 22 },
  logout: {
    marginTop: 16,
    minHeight: 56,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#f3d0d8',
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'stretch',
  },
  logoutPressed: { backgroundColor: '#fdf2f4' },
  logoutText: { color: '#9f1239', fontWeight: '800', fontSize: 16 },
  deleteLink: { alignSelf: 'center', marginTop: 18, minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
  deleteText: { color: '#9f1239', fontSize: 13, fontWeight: '600', textDecorationLine: 'underline' },
});
