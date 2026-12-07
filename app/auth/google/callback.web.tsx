import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { postSocialLogin } from '../../../api/social';
import { Seo } from '../../../components/Seo';
import { WebPage } from '../../../components/web/WebShell';
import { useAuth } from '../../../contexts/AuthContext';
import { destinationAfterLogin } from '../../../utils/destinationAfterLogin';
import {
  captureGoogleCallbackHash,
  clearGoogleCallbackHash,
  resolveGoogleCallback,
  saveGoogleAuthError,
  saveGoogleTermsResume,
  takeGoogleRedirectRequest,
  type WebStore,
} from '../../../utils/googleRedirect';
import { socialErrorMessage } from '../../../utils/socialAuth';

let googleCallbackStarted = false;

function webStore(): WebStore | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

export default function GoogleCallbackPage() {
  const router = useRouter();
  const { completeSocialLogin } = useAuth();
  const routerRef = useRef(router);
  const completeRef = useRef(completeSocialLogin);
  const [message, setMessage] = useState('');

  useEffect(() => {
    routerRef.current = router;
    completeRef.current = completeSocialLogin;
  }, [router, completeSocialLogin]);

  useEffect(() => {
    if (googleCallbackStarted) return undefined;
    googleCallbackStarted = true;

    const fail = (text: string) => {
      const storage = webStore();
      if (storage) saveGoogleAuthError(storage, text);
      window.setTimeout(() => {
        setMessage(text);
        routerRef.current.replace('/login');
      }, 0);
    };

    void (async () => {
      const storage = webStore();
      if (!storage || typeof window === 'undefined') {
        fail('Nie udało się potwierdzić logowania Google. Spróbuj ponownie.');
        return;
      }
      try {
        const captured = captureGoogleCallbackHash(window.location, storage);
        if (captured.scrub) {
          window.history.replaceState({}, '', captured.url || '/auth/google/callback');
        }
        const request = takeGoogleRedirectRequest(storage);
        const action = resolveGoogleCallback(captured.hash, request);
        clearGoogleCallbackHash(storage);
        if (action.type === 'error') {
          fail(action.message);
          return;
        }
        const result = await postSocialLogin('google', {
          idToken: action.idToken,
          nonce: action.nonce,
        });
        if (result.status === 'terms_required') {
          saveGoogleTermsResume(storage, {
            idToken: action.idToken,
            nonce: action.nonce,
            email: result.email,
            firstName: result.first_name,
            lastName: result.last_name,
            remember: action.remember,
            nextPath: action.nextPath,
          });
          routerRef.current.replace(action.returnPath);
          return;
        }
        const user = await completeRef.current(
          { access: result.access, refresh: result.refresh, user: result.user },
          action.remember,
        );
        routerRef.current.replace(
          destinationAfterLogin(user, action.nextPath, 'web') as never,
        );
      } catch (error) {
        fail(socialErrorMessage(error, 'google'));
      }
    })();
    return undefined;
  }, []);

  return (
    <WebPage title="Logowanie" lede="Kończymy logowanie przez Google.">
      <Seo title="Logowanie Google" description="Logowanie przez Google." path="/auth/google/callback" noindex />
      <View style={styles.card} testID="google-callback">
        {message ? (
          <Text testID="google-callback-error" style={styles.error}>{message}</Text>
        ) : (
          <View style={styles.row}>
            <ActivityIndicator color="#6d28d9" />
            <Text style={styles.text}>Logowanie…</Text>
          </View>
        )}
      </View>
    </WebPage>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: 20,
    maxWidth: 460,
    backgroundColor: '#fff',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e6e1f0',
    padding: 20,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  text: { color: '#3f3a4c', fontWeight: '700' },
  error: { color: '#9f1239', fontWeight: '700' },
});
