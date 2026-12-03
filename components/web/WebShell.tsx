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

function useWebAssets(pathname: string) {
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

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const root = document.querySelector('[data-testid="sessly-main"]');
    if (!root) return undefined;
    const release = () => {
      root.querySelectorAll('div').forEach((node) => {
        const el = node as HTMLElement;
        if (el.closest('[role="dialog"]') || el.getAttribute('aria-modal') === 'true') return;
        const style = getComputedStyle(el);
        const pinned = style.position === 'absolute'
          && style.top === '0px'
          && style.bottom === '0px'
          && style.left === '0px'
          && style.right === '0px';
        if (!pinned) return;
        el.style.setProperty('position', 'relative', 'important');
        el.style.setProperty('top', 'auto', 'important');
        el.style.setProperty('right', 'auto', 'important');
        el.style.setProperty('bottom', 'auto', 'important');
        el.style.setProperty('left', 'auto', 'important');
        el.style.setProperty('height', 'auto', 'important');
        el.style.setProperty('overflow', 'visible', 'important');
        el.style.setProperty('flex', 'none', 'important');
      });
    };
    release();
    const observer = new MutationObserver(release);
    observer.observe(root, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [pathname]);
}

export function WebShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  useWebAssets(pathname);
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
      <View style={styles.header} testID="sessly-header" accessibilityRole="header">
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
                  {`Powiadomienia${unreadCount > 0 ? ` (${unreadCount > 9 ? '9+' : unreadCount})` : ''}`}
                </Link>
                <Pressable
                  testID="sessly-account"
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
      <View style={styles.main} testID="sessly-main">{children}</View>
      <View style={styles.footer} testID="sessly-footer">
        <View style={styles.footerGrid} testID="sessly-footer-grid">
          <View style={styles.footerCol}>
            <Text style={styles.footerStrong}>SESSLY sp. z o.o.</Text>
            <Text style={styles.footerNote}>ul. Wileńska 39 Box 99, 76-200 Słupsk</Text>
            <Text style={styles.footerNote}>NIP 8393264130 · REGON 544267740 · KRS 0001228185</Text>
          </View>
          <View style={styles.footerCol} accessibilityLabel="Produkt">
            <Link href="/map" style={styles.footerLink}>Mapa salonów</Link>
            <Link href="/dla-firm" style={styles.footerLink}>Dla firm</Link>
            <Link href="/login" style={styles.footerLink}>Zaloguj się</Link>
            <Link href="/register" style={styles.footerLink}>Załóż konto</Link>
          </View>
          <View style={styles.footerCol} accessibilityLabel="Informacje prawne">
            <Link href="/privacy" style={styles.footerLink}>Polityka prywatności</Link>
            <Link href="/terms" style={styles.footerLink}>Regulamin</Link>
            <Link href="/cennik" style={styles.footerLink}>Cennik</Link>
            <Link href="/umowa-powierzenia" style={styles.footerLink}>Umowa powierzenia</Link>
            <Link href="/ranking" style={styles.footerLink}>Kolejność wyników</Link>
            <Link href="/usun-konto" style={styles.footerLink}>Usunięcie konta</Link>
            <Link href="mailto:support@sessly.pl" style={styles.footerLink}>support@sessly.pl</Link>
            <Text style={styles.footerFine} testID="sessly-footer-note">
              Sessly używa wyłącznie niezbędnej pamięci przeglądarki — do utrzymania logowania, zapamiętania języka i ochrony przed nadużyciami. Nie używamy cookies analitycznych ani reklamowych. Mapa jest pobierana z serwerów OpenStreetMap.{' '}
              <Link href="/privacy#11" style={styles.footerFineLink}>Polityka prywatności</Link>
            </Text>
          </View>
        </View>
      </View>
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
  shell: { backgroundColor: '#f5f3f8', minHeight: '100vh', width: '100%' },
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
  wide: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 2, flexWrap: 'nowrap' },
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
    fontSize: 15,
    lineHeight: 44,
    overflow: 'hidden',
  },
  guest: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  slot: { width: 88, height: 44 },
  accountWrap: { flexDirection: 'row', alignItems: 'center', position: 'relative', gap: 4 },
  bell: {
    minHeight: 44,
    height: 44,
    paddingHorizontal: 8,
    color: '#16141f',
    fontWeight: '800',
    fontSize: 15,
    lineHeight: 44,
  },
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
  main: { width: '100%', maxWidth: 1180, alignSelf: 'center', flexGrow: 1, flexShrink: 0 },
  footer: {
    width: '100%',
    paddingVertical: 26,
    paddingHorizontal: 16,
    borderTopWidth: 1,
    borderTopColor: '#e6e1f0',
    backgroundColor: '#fff',
  },
  footerGrid: { width: '100%', maxWidth: 1180, alignSelf: 'center', gap: 20 },
  footerCol: { gap: 8, alignItems: 'flex-start' },
  footerStrong: { fontWeight: '800', color: '#16141f', fontSize: 15 },
  footerNote: { color: '#3f3a4c', fontWeight: '600', fontSize: 15 },
  footerLink: { fontWeight: '800', color: '#16141f', fontSize: 15, minHeight: 32 },
  footerFine: { marginTop: 12, color: '#5c5670', fontWeight: '600', fontSize: 13, lineHeight: 19 },
  footerFineLink: { fontWeight: '800', color: '#16141f', fontSize: 13 },
  page: { paddingHorizontal: 16, paddingTop: 22, paddingBottom: 28 },
  h1: { fontSize: 32, fontWeight: '800', letterSpacing: -0.6, color: '#16141f' },
  lede: { marginTop: 8, color: '#3f3a4c', fontSize: 16, fontWeight: '600', maxWidth: 640 },
});
