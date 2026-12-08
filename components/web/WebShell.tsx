import { createElement, useEffect, useRef, type ReactNode } from 'react';
import { Link, usePathname, useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../../contexts/AuthContext';
import { useNotifications } from '../../contexts/NotificationsContext';
import { bindSesslyHeader, closeSesslyMenu, headerHtml, isSpaPath } from '../../web-landing/header';
import { copy } from '../../web-landing/locale';
import { localeTriggerHtml, setLocaleActions } from '../../web-landing/localePicker';
import { useLocale } from '../../contexts/LocaleContext';
import { COMPANY_IMPRINT } from '../../constants/companyImprint';
import { WEB_PAGE_BACKGROUND } from '../../constants/webPaper';
import { WEB_CSS } from './webCss';

function useWebAssets(pathname: string) {
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const fontId = 'sessly-web-font';
    if (!document.getElementById(fontId) && !document.querySelector('link[href="/marketplace/fonts.css"]')) {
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
    const chromeId = 'sessly-chrome-css';
    if (!document.getElementById('sessly-chrome') && !document.getElementById(chromeId) && !document.querySelector('link[href="/marketplace/chrome.css"]')) {
      const link = document.createElement('link');
      link.id = chromeId;
      link.rel = 'stylesheet';
      link.href = '/marketplace/chrome.css';
      document.head.appendChild(link);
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

function ShellLink({ href, children, fine = false }: { href: string; children: ReactNode; fine?: boolean }) {
  const path = href.split('#')[0];
  if (isSpaPath(path)) {
    return <Link href={href as never} style={fine ? styles.footerFineLink : styles.footerLink}>{children}</Link>;
  }
  return createElement('a', { href, className: fine ? 'sessly-footer-fine' : 'sessly-footer-link' }, children);
}

export function WebShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  useWebAssets(pathname);
  const { user, isLoggedIn, isLoading, logout } = useAuth();
  const { language, currency, setLanguage, setCurrency } = useLocale();
  const { unreadCount } = useNotifications();
  const signOutRef = useRef(logout);
  const routerRef = useRef(router);
  const localeRef = useRef({ setLanguage, setCurrency });
  const headerRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    signOutRef.current = logout;
    routerRef.current = router;
    localeRef.current = { setLanguage, setCurrency };
    setLocaleActions({
      onLocale: (patch) => {
        if (patch.language === 'pl' || patch.language === 'en' || patch.language === 'de') {
          void localeRef.current.setLanguage(patch.language);
        }
        if (patch.currency === 'PLN' || patch.currency === 'EUR') {
          void localeRef.current.setCurrency(patch.currency);
        }
      },
    });
  }, [logout, router, setLanguage, setCurrency]);
  useEffect(() => {
    closeSesslyMenu(headerRef.current);
  }, [pathname]);
  useEffect(() => {
    const node = headerRef.current;
    if (!node) return undefined;
    return bindSesslyHeader(node, {
      onNavigate: (href) => {
        routerRef.current.push(href as never);
      },
      onSignOut: () => {
        void signOutRef.current().then(() => {
          if (typeof window !== 'undefined') window.location.assign('/');
        });
      },
    });
  }, []);

  return (
    <View style={styles.shell} testID="sessly-shell">
      {createElement('div', {
        ref: headerRef,
        'data-testid': 'sessly-header',
        className: 'sessly-header',
        dangerouslySetInnerHTML: {
          __html: headerHtml({
            pathname,
            user: isLoggedIn ? user : null,
            loading: isLoading && !isLoggedIn,
            unread: unreadCount,
            language,
            currency,
          }),
        },
      })}
      <View style={styles.main} testID="sessly-main">{children}</View>
      <View style={styles.footer} testID="sessly-footer">
        <View style={styles.footerGrid} testID="sessly-footer-grid">
          <View style={styles.footerCol} accessibilityLabel={copy(language, 'footer.product')}>
            <ShellLink href="/map">{copy(language, 'footer.map')}</ShellLink>
            <ShellLink href="/dla-firm">{copy(language, 'footer.forBusiness')}</ShellLink>
            {isLoggedIn ? (
              <>
                <ShellLink href="/account">{copy(language, 'footer.account')}</ShellLink>
                <ShellLink href="/account/preferences">{copy(language, 'footer.settings')}</ShellLink>
              </>
            ) : (
              <>
                <ShellLink href="/login">{copy(language, 'nav.signIn')}</ShellLink>
                <ShellLink href="/register">{copy(language, 'nav.register')}</ShellLink>
              </>
            )}
          </View>
          <View style={styles.footerCol} accessibilityLabel={copy(language, 'footer.legal')}>
            <ShellLink href="/privacy">{copy(language, 'footer.privacy')}</ShellLink>
            <ShellLink href="/terms">{copy(language, 'footer.terms')}</ShellLink>
            <ShellLink href="/cennik">{copy(language, 'footer.pricing')}</ShellLink>
            <ShellLink href="/umowa-powierzenia">{copy(language, 'footer.dpa')}</ShellLink>
            <ShellLink href="/ranking">{copy(language, 'footer.ranking')}</ShellLink>
            {createElement('a', { href: 'mailto:support@sessly.pl', className: 'sessly-footer-link' }, 'support@sessly.pl')}
          </View>
        </View>
        <Text style={styles.footerNote} testID="sessly-footer-note">
          {copy(language, 'footer.note')}{' '}
          <ShellLink href="/privacy#11" fine>{copy(language, 'footer.privacy')}</ShellLink>
        </Text>
        <View style={styles.footerBottom}>
          {createElement('div', {
            'data-testid': 'sessly-locale-footer-slot',
            dangerouslySetInnerHTML: {
              __html: localeTriggerHtml(language, currency, { testId: 'sessly-locale-footer' }),
            },
          })}
          <Text style={styles.footerCopy} testID="sessly-footer-copy">
            <ShellLink href="/terms" fine>© 2026 Sessly</ShellLink>
          </Text>
        </View>
        <Text style={styles.footerLegal} testID="sessly-footer-legal">
          {COMPANY_IMPRINT}
        </Text>
      </View>
    </View>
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
  shell: { backgroundColor: WEB_PAGE_BACKGROUND, minHeight: '100vh', width: '100%' },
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
    borderTopWidth: 1,
    borderTopColor: '#e6e1f0',
    backgroundColor: '#fff',
  },
  footerGrid: { width: '100%', maxWidth: 1180, alignSelf: 'center', gap: 20 },
  footerCol: { gap: 8, alignItems: 'flex-start' },
  footerNote: {
    width: '100%',
    maxWidth: 1180,
    alignSelf: 'center',
    marginTop: 18,
    color: '#5c5670',
    fontWeight: '600',
    fontSize: 13,
    lineHeight: 19,
  },
  footerBottom: {
    width: '100%',
    maxWidth: 1180,
    alignSelf: 'center',
    marginTop: 14,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 12,
  },
  footerCopy: { color: '#8b849c', fontSize: 12, fontWeight: '600', lineHeight: 18 },
  footerLegal: {
    width: '100%',
    maxWidth: 1180,
    alignSelf: 'center',
    marginTop: 4,
    color: '#8b849c',
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 18,
  },
  footerLink: { fontWeight: '800', color: '#16141f', fontSize: 15, minHeight: 32 },
  footerFineLink: { fontWeight: '800', color: '#16141f', fontSize: 13 },
  page: { paddingTop: 22, paddingBottom: 28 },
  h1: { fontSize: 32, fontWeight: '800', letterSpacing: -0.6, color: '#16141f' },
  lede: { marginTop: 8, color: '#3f3a4c', fontSize: 16, fontWeight: '600', maxWidth: 640 },
});
