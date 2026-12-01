import { useEffect } from 'react';
import { Platform, Pressable, Text, View, StyleSheet } from 'react-native';
import { Stack, useRouter, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { EmailVerificationBanner } from '../components/EmailVerificationBanner';
import { RouteTitle } from '../components/RouteTitle';
import { FeedbackHost } from '../components/ui/FeedbackHost';
import { AuthProvider } from '../contexts/AuthContext';
import { FavoritesProvider } from '../contexts/FavoritesContext';
import { LocaleProvider } from '../contexts/LocaleContext';
import { LocationProvider } from '../contexts/LocationContext';
import { NotificationsProvider } from '../contexts/NotificationsContext';
import { initErrorReporting, reportError } from '../utils/errorReporting';
import { subscribeToNotificationOpens } from '../utils/push';
import { onSessionExpired } from '../utils/session';

SplashScreen.preventAutoHideAsync();

export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => {
    reportError(error);
  }, [error]);
  return (
    <View style={styles.boundary}>
      <Text style={styles.boundaryTitle}>Coś poszło nie tak</Text>
      <Text style={styles.boundaryMessage}>{error?.message || 'Nieoczekiwany błąd.'}</Text>
      <Pressable style={styles.boundaryButton} onPress={retry}>
        <Text style={styles.boundaryButtonText}>Spróbuj ponownie</Text>
      </Pressable>
    </View>
  );
}

const WEB_FOCUS_CSS = `
@media (hover: hover) and (pointer: fine) {
  a[href], button, [role="button"], [role="tab"], [role="link"] { cursor: pointer; }
  [role="tab"]:hover { background-color: rgba(139, 92, 246, 0.1); }
  a[href]:hover, button:hover, [role="button"]:hover { filter: brightness(0.97); }
}
:focus { outline: none; }
:focus-visible {
  outline: 2px solid #7C3AED;
  outline-offset: 2px;
}
@media (min-width: 1024px) {
  div:has(> [role="tablist"]) {
    background: transparent !important;
    border-color: transparent !important;
    box-shadow: none !important;
    height: auto !important;
    padding: 0 0 16px !important;
  }
  [role="tablist"] {
    width: min(720px, calc(100% - 48px));
    max-width: 720px;
    margin-inline: auto;
    flex: none;
    background: #fff;
    border: 1px solid #E2E8F0;
    border-radius: 18px;
    box-shadow: 0 10px 30px rgba(76, 29, 149, 0.08);
    overflow: hidden;
  }
}
`;

function SessionAndPushBridge() {
  const router = useRouter();
  useEffect(() => onSessionExpired(() => {
    router.replace('/(auth)/login');
  }), [router]);
  useEffect(() => subscribeToNotificationOpens((data) => {
    const appointmentId = data.appointment_id || data.appointmentId;
    if (appointmentId) {
      router.push(`/appointment/${String(appointmentId)}` as never);
    }
  }), [router]);
  return null;
}

export default function RootLayout() {
  useEffect(() => {
    SplashScreen.hideAsync();
    initErrorReporting();
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const id = 'sessly-web-interaction';
    if (document.getElementById(id)) return;
    const style = document.createElement('style');
    style.id = id;
    style.textContent = WEB_FOCUS_CSS;
    document.head.appendChild(style);
  }, []);

  return (
    <AuthProvider>
      <LocaleProvider>
        <LocationProvider>
          <FavoritesProvider>
            <NotificationsProvider>
              <View style={styles.root}>
                <RouteTitle />
                <SessionAndPushBridge />
                <EmailVerificationBanner />
                <View style={styles.stack}>
                  <Stack screenOptions={{ headerShown: false }}>
                    <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                    <Stack.Screen name="(auth)" options={{ headerShown: false }} />
                  </Stack>
                </View>
                <FeedbackHost />
              </View>
            </NotificationsProvider>
          </FavoritesProvider>
        </LocationProvider>
      </LocaleProvider>
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  stack: {
    flex: 1,
  },
  boundary: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#F8FAFC',
  },
  boundaryTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 8,
  },
  boundaryMessage: {
    fontSize: 16,
    color: '#64748B',
    textAlign: 'center',
    marginBottom: 24,
  },
  boundaryButton: {
    backgroundColor: '#8B5CF6',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  boundaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
