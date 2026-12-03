import { useEffect, useState, type ReactNode } from 'react';
import { Link, usePathname } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { RemoteImage as Image } from '../RemoteImage';
import { useAuth } from '../../contexts/AuthContext';
import { useNotifications } from '../../contexts/NotificationsContext';
import { WEB_CSS } from './webCss';

const NAV = [
  { href: '/home', label: 'Szukaj' },
  { href: '/map', label: 'Mapa' },
  { href: '/favorites', label: 'Ulubione' },
  { href: '/appointments', label: 'Wizyty' },
] as const;

function useWebAssets() {
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const fontId = 'sessly-web-font';
    if (!document.getElementById(fontId)) {
      const link = document.createElement('link');
      link.id = fontId;
      link.rel = 'stylesheet';
      link.href = '/marketplace/fonts.css';
      document.head.appendChild(link);
    }
    const cssId = 'sessly-web-shell-css';
    if (!document.getElementById(cssId)) {
      const style = document.createElement('style');
      style.id = cssId;
      style.textContent = WEB_CSS;
      document.head.appendChild(style);
    }
  }, []);
}

export function WebShell({ children }: { children: ReactNode }) {
  useWebAssets();
  const pathname = usePathname();
  const { user, isLoggedIn, isLoading, logout } = useAuth();
  const { unreadCount } = useNotifications();
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const name = user?.first_name || user?.username || 'Konto';
  const team = user?.role === 'business_owner' || user?.role === 'staff';

  const closeMenus = () => {
    setMenuOpen(false);
    setAccountOpen(false);
  };

  const active = (href: string) => pathname === href || (href !== '/home' && pathname.startsWith(`${href}/`));

  const signOut = async () => {
    closeMenus();
    await logout();
    if (typeof window !== 'undefined') window.location.assign('/');
  };

  return (
    <View style={styles.shell} testID="sessly-shell">
      <View style={styles.header} accessibilityRole="header">
        <View style={styles.headerInner}>
          <Link href="/home" style={styles.brand} accessibilityLabel="Sessly, strona główna" onPress={closeMenus}>
            <Image source={require('../../assets/images/sessly-mark.png')} style={styles.mark} contentFit="contain" />
            <Text style={styles.brandText}>Sessly</Text>
          </Link>
          <View style={styles.wide} testID="sessly-nav-wide" accessibilityLabel="Główne">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href as never}
                style={[styles.link, active(item.href) && styles.linkOn]}
                accessibilityRole="link"
                onPress={closeMenus}
              >
                {item.label}
              </Link>
            ))}
            <Link href="/dla-firm" style={styles.link}>Dla firm</Link>
            {isLoading ? <View style={styles.slot} /> : isLoggedIn ? (
              <View style={styles.accountWrap}>
                <Link href="/account/notifications" style={styles.bell} accessibilityLabel="Powiadomienia">
                  <Text style={styles.bellText}>Powiadomienia{unreadCount > 0 ? ` (${unreadCount > 9 ? '9+' : unreadCount})` : ''}</Text>
                </Link>
                <Pressable
                  style={styles.accountBtn}
                  onPress={() => setAccountOpen((open) => !open)}
                  accessibilityRole="button"
                  accessibilityLabel="Menu konta"
                  accessibilityState={{ expanded: accountOpen }}
                >
                  {user?.avatar_url ? (
                    <Image source={{ uri: user.avatar_url }} style={styles.avatar} contentFit="cover" />
                  ) : (
                    <View style={styles.avatarFallback}>
                      <Text style={styles.avatarLetter}>{(name[0] || '?').toUpperCase()}</Text>
                    </View>
                  )}
                  <Text style={styles.accountName} numberOfLines={1}>{name}</Text>
                </Pressable>
                {accountOpen ? (
                  <View style={styles.menu}>
                    <MenuLink href="/account" label="Konto" onPress={closeMenus} />
                    <MenuLink href="/account/preferences" label="Ustawienia" onPress={closeMenus} />
                    <MenuLink href="/account/edit-profile" label="Edytuj profil" onPress={closeMenus} />
                    {team ? <MenuLink href={user?.role === 'staff' ? '/business/staff-home' : '/business'} label="Panel salonu" onPress={closeMenus} /> : null}
                    {user?.role === 'business_owner' ? <MenuLink href="/business/subscription" label="Subskrypcja" onPress={closeMenus} /> : null}
                    <Pressable onPress={() => { void signOut(); }} style={styles.menuItem} accessibilityRole="button">
                      <Text style={styles.menuDanger}>Wyloguj się</Text>
                    </Pressable>
                  </View>
                ) : null}
              </View>
            ) : (
              <View style={styles.guest}>
                <Link href="/login" style={styles.link}>Zaloguj się</Link>
                <Link href="/register" style={styles.cta}>Załóż konto</Link>
              </View>
            )}
          </View>
          <Pressable
            testID="sessly-nav-toggle"
            style={styles.burger}
            onPress={() => setMenuOpen((open) => !open)}
            accessibilityRole="button"
            accessibilityLabel={menuOpen ? 'Zamknij menu' : 'Otwórz menu'}
            accessibilityState={{ expanded: menuOpen }}
          >
            <Text style={styles.burgerIcon}>{menuOpen ? '✕' : '☰'}</Text>
          </Pressable>
        </View>
        {menuOpen ? (
          <View style={styles.drawer} testID="sessly-nav-drawer">
            {NAV.map((item) => (
              <Link key={item.href} href={item.href as never} style={styles.drawerLink} onPress={closeMenus}>
                {item.label}
              </Link>
            ))}
            <Link href="/dla-firm" style={styles.drawerLink} onPress={closeMenus}>Dla firm</Link>
            {isLoggedIn ? (
              <>
                <Link href="/account" style={styles.drawerLink} onPress={closeMenus}>Konto</Link>
                <Link href="/account/notifications" style={styles.drawerLink} onPress={closeMenus}>Powiadomienia</Link>
                <Link href="/account/preferences" style={styles.drawerLink} onPress={closeMenus}>Ustawienia</Link>
                {team ? (
                  <Link href={(user?.role === 'staff' ? '/business/staff-home' : '/business') as never} style={styles.drawerLink} onPress={closeMenus}>
                    Panel salonu
                  </Link>
                ) : null}
                <Pressable onPress={() => { void signOut(); }} style={styles.drawerLink}>
                  <Text style={styles.menuDanger}>Wyloguj się</Text>
                </Pressable>
              </>
            ) : (
              <>
                <Link href="/login" style={styles.drawerLink} onPress={closeMenus}>Zaloguj się</Link>
                <Link href="/register" style={styles.drawerLink} onPress={closeMenus}>Załóż konto</Link>
              </>
            )}
          </View>
        ) : null}
      </View>
      <View style={styles.main}>{children}</View>
    </View>
  );
}

function MenuLink({ href, label, onPress }: { href: string; label: string; onPress: () => void }) {
  return (
    <Link href={href as never} style={styles.menuItem} onPress={onPress}>
      <Text style={styles.menuText}>{label}</Text>
    </Link>
  );
}

export function WebPage({
  title,
  lede,
  children,
}: {
  title: string;
  lede?: string;
  children: ReactNode;
}) {
  return (
    <View style={styles.page}>
      <Text style={styles.h1} accessibilityRole="header">{title}</Text>
      {lede ? <Text style={styles.lede}>{lede}</Text> : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  shell: { flex: 1, backgroundColor: '#f5f3f8' },
  header: {
    backgroundColor: 'rgba(255,255,255,0.96)',
    borderBottomWidth: 1,
    borderBottomColor: '#e6e1f0',
    zIndex: 20,
  },
  headerInner: {
    width: '100%',
    maxWidth: 1180,
    alignSelf: 'center',
    minHeight: 64,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, paddingRight: 8 },
  mark: { width: 32, height: 32, borderRadius: 8 },
  brandText: { fontSize: 18, fontWeight: '800', color: '#16141f', letterSpacing: -0.4 },
  wide: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 2, flexWrap: 'wrap' },
  link: {
    minHeight: 44,
    paddingHorizontal: 10,
    borderRadius: 999,
    color: '#16141f',
    fontWeight: '800',
    fontSize: 15,
    textAlign: 'center',
    textAlignVertical: 'center',
    lineHeight: 44,
  },
  linkOn: { backgroundColor: '#f3eefe', color: '#4c1d95' },
  cta: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: '#6d28d9',
    color: '#fff',
    fontWeight: '800',
    lineHeight: 44,
    overflow: 'hidden',
  },
  guest: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  slot: { width: 88, height: 44 },
  accountWrap: { flexDirection: 'row', alignItems: 'center', position: 'relative', gap: 4 },
  bell: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 },
  bellText: { color: '#16141f', fontWeight: '800', fontSize: 14 },
  accountBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, paddingHorizontal: 8, borderRadius: 999 },
  avatar: { width: 32, height: 32, borderRadius: 16 },
  avatarFallback: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#f3eefe', alignItems: 'center', justifyContent: 'center' },
  avatarLetter: { color: '#6d28d9', fontWeight: '800' },
  accountName: { maxWidth: 120, fontWeight: '800', color: '#16141f' },
  menu: {
    position: 'absolute',
    top: 48,
    right: 0,
    width: 220,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e6e1f0',
    borderRadius: 16,
    paddingVertical: 6,
    zIndex: 30,
    shadowColor: '#281050',
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
  },
  menuItem: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 14 },
  menuText: { fontWeight: '800', color: '#16141f' },
  menuDanger: { fontWeight: '800', color: '#9f1239' },
  burger: {
    display: 'none',
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
  burgerIcon: { fontSize: 22, fontWeight: '700', color: '#16141f' },
  drawer: { borderTopWidth: 1, borderTopColor: '#e6e1f0', backgroundColor: '#fff', paddingHorizontal: 16, paddingBottom: 8 },
  drawerLink: { minHeight: 44, justifyContent: 'center', fontWeight: '800', color: '#16141f', fontSize: 16 },
  main: { flex: 1, width: '100%', maxWidth: 1180, alignSelf: 'center' },
  page: { flex: 1, paddingHorizontal: 16, paddingTop: 22, paddingBottom: 28 },
  h1: { fontSize: 32, fontWeight: '800', letterSpacing: -0.6, color: '#16141f' },
  lede: { marginTop: 8, color: '#3f3a4c', fontSize: 16, fontWeight: '600', maxWidth: 640 },
});
