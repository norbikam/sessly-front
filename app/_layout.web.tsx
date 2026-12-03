import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Stack, useRouter, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { EmailVerificationBanner } from '../components/EmailVerificationBanner';
import { RouteTitle } from '../components/RouteTitle';
import { FeedbackHost } from '../components/ui/FeedbackHost';
import { WebShell } from '../components/web/WebShell';
import { AuthProvider } from '../contexts/AuthContext';
import { FavoritesProvider } from '../contexts/FavoritesContext';
import { LocaleProvider } from '../contexts/LocaleContext';
import { LocationProvider } from '../contexts/LocationContext';
import { NotificationsProvider } from '../contexts/NotificationsContext';
import { initErrorReporting, reportError } from '../utils/errorReporting';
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

function SessionBridge() {
  const router = useRouter();
  useEffect(() => onSessionExpired(() => {
    router.replace('/login');
  }), [router]);
  return null;
}

export default function WebRootLayout() {
  useEffect(() => {
    SplashScreen.hideAsync();
    initErrorReporting();
  }, []);

  return (
    <AuthProvider>
      <LocaleProvider>
        <LocationProvider>
          <FavoritesProvider>
            <NotificationsProvider>
              <View style={styles.root}>
                <RouteTitle />
                <SessionBridge />
                <EmailVerificationBanner />
                <WebShell>
                  <View style={styles.stack}>
                    <Stack screenOptions={{ headerShown: false }}>
                      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                      <Stack.Screen name="(auth)" options={{ headerShown: false }} />
                      <Stack.Screen name="home" options={{ headerShown: false }} />
                    </Stack>
                  </View>
                </WebShell>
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
  root: { flexGrow: 1, backgroundColor: '#f5f3f8', minHeight: '100%' },
  stack: { flex: 1 },
  boundary: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, backgroundColor: '#f5f3f8' },
  boundaryTitle: { fontSize: 22, fontWeight: '800', color: '#16141f', marginBottom: 8 },
  boundaryMessage: { fontSize: 16, color: '#3f3a4c', textAlign: 'center', marginBottom: 24 },
  boundaryButton: { backgroundColor: '#6d28d9', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12 },
  boundaryButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
