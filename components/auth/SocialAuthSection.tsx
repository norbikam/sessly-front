import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { postSocialLogin } from '../../api/social';
import { CLIENT_TERMS_LABEL } from '../../constants/legalUi';
import { useAuth } from '../../contexts/AuthContext';
import { ConsentLabel } from '../legal/ConsentLabel';
import { destinationAfterLogin, type LoginPlatform } from '../../utils/destinationAfterLogin';
import { consumeGoogleTermsResume } from '../../utils/googleRedirect';
import {
  socialButtonsAvailable,
  socialErrorMessage,
  type SocialProvider,
} from '../../utils/socialAuth';
import { AppleSignInSlot } from './appleButton';
import { GoogleSignInSlot } from './googleButton';

type Props = {
  remember?: boolean;
  nextPath?: string | null;
  /** Draw the "lub" rule above the buttons. Native login already has one. */
  divider?: boolean;
  caption?: string;
};

type Pending = {
  provider: SocialProvider;
  idToken: string;
  nonce: string;
  firstName?: string;
  lastName?: string;
  email: string;
  remember?: boolean;
  nextPath?: string;
};

function platformKind(): 'web' | 'ios' | 'android' {
  if (Platform.OS === 'web') return 'web';
  if (Platform.OS === 'ios') return 'ios';
  return 'android';
}

/**
 * Google (and, on iOS, Sign in with Apple) kept out of the login form
 * so the password fields can change without touching this block.
 */
export function SocialAuthSection({ remember = true, nextPath, divider = true, caption }: Props) {
  const router = useRouter();
  const { completeSocialLogin } = useAuth();
  const availability = socialButtonsAvailable({
    platform: platformKind(),
    expoGo: Platform.OS !== 'web' && Constants.executionEnvironment === 'storeClient',
    webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
    iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
    appleEnabled: process.env.EXPO_PUBLIC_APPLE_SIGNIN === '1',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState<Pending | null>(null);
  const [accepted, setAccepted] = useState(false);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return undefined;
    const resume = consumeGoogleTermsResume(window.sessionStorage);
    if (!resume) return undefined;
    const timer = window.setTimeout(() => {
      setPending({
        provider: 'google',
        idToken: resume.idToken,
        nonce: resume.nonce,
        email: resume.email,
        firstName: resume.firstName,
        lastName: resume.lastName,
        remember: resume.remember,
        nextPath: resume.nextPath,
      });
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const finish = async (
    provider: SocialProvider,
    idToken: string,
    nonce: string,
    acceptTerms: boolean,
    name?: { firstName?: string | null; lastName?: string | null },
    options?: { remember?: boolean; nextPath?: string | null },
  ) => {
    const rememberChoice = options?.remember ?? remember;
    const nextChoice = options?.nextPath ?? nextPath;
    setBusy(true);
    setError('');
    try {
      const result = await postSocialLogin(provider, {
        idToken,
        nonce,
        acceptTerms,
        firstName: name?.firstName || undefined,
        lastName: name?.lastName || undefined,
      });
      if (result.status === 'terms_required') {
        setPending({
          provider,
          idToken,
          nonce,
          email: result.email,
          firstName: name?.firstName || result.first_name,
          lastName: name?.lastName || result.last_name,
          remember: rememberChoice,
          nextPath: nextChoice || undefined,
        });
        setAccepted(false);
        return;
      }
      await completeSocialLogin(
        { access: result.access, refresh: result.refresh, user: result.user },
        rememberChoice,
      );
      const platform: LoginPlatform = Platform.OS === 'web' ? 'web' : 'native';
      router.replace(destinationAfterLogin(result.user, nextChoice, platform) as never);
    } catch (err) {
      setError(socialErrorMessage(err, provider));
    } finally {
      setBusy(false);
    }
  };

  const onGoogle = (idToken: string, nonce: string) => {
    void finish('google', idToken, nonce, false);
  };
  const onApple = (
    idToken: string,
    nonce: string,
    name?: { firstName?: string | null; lastName?: string | null },
  ) => {
    void finish('apple', idToken, nonce, false, name);
  };

  if (!availability.google && !availability.apple) return null;

  const confirmTerms = () => {
    if (!pending) return;
    if (!accepted) {
      setError('Zaakceptuj regulamin i politykę prywatności.');
      return;
    }
    void finish(pending.provider, pending.idToken, pending.nonce, true, {
      firstName: pending.firstName,
      lastName: pending.lastName,
    }, {
      remember: pending.remember,
      nextPath: pending.nextPath,
    });
  };

  return (
    <View style={styles.wrap} testID="social-auth">
      {divider ? (
        <View style={styles.dividerRow}>
          <View style={styles.line} />
          <Text style={styles.or}>lub</Text>
          <View style={styles.line} />
        </View>
      ) : null}
      {availability.apple ? (
        <AppleSignInSlot disabled={busy} onCredential={onApple} onError={setError} />
      ) : null}
      {availability.google ? (
        <GoogleSignInSlot
          disabled={busy}
          remember={remember}
          nextPath={nextPath}
          onCredential={onGoogle}
          onError={setError}
        />
      ) : null}
      {busy ? (
        <View style={styles.loading} testID="social-auth-loading">
          <ActivityIndicator color="#6d28d9" />
          <Text style={styles.loadingText}>Logowanie…</Text>
        </View>
      ) : null}
      {error ? <Text style={styles.error} testID="social-auth-error">{error}</Text> : null}
      {pending ? (
        <View style={styles.terms} testID="social-terms">
          <Text style={styles.termsTitle}>
            {pending.email
              ? `Tworzymy konto dla ${pending.email}.`
              : 'Tworzymy nowe konto.'}
          </Text>
          <Pressable
            testID="social-terms-checkbox"
            accessibilityRole="checkbox"
            accessibilityState={{ checked: accepted }}
            onPress={() => { setAccepted((value) => !value); setError(''); }}
            style={styles.termsRow}
          >
            <View style={[styles.checkbox, accepted && styles.checkboxOn]}>
              {accepted ? <Text style={styles.tick}>✓</Text> : null}
            </View>
            <ConsentLabel text={CLIENT_TERMS_LABEL} />
          </Pressable>
          <Pressable
            testID="social-terms-submit"
            accessibilityRole="button"
            onPress={confirmTerms}
            style={styles.termsButton}
          >
            <Text style={styles.termsButtonText}>Załóż konto</Text>
          </Pressable>
        </View>
      ) : null}
      {caption && (availability.google || availability.apple) ? (
        <Text style={styles.caption}>{caption}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '100%', gap: 10, marginTop: 4 },
  dividerRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 8 },
  line: { flex: 1, height: 1, backgroundColor: '#E5E7EB' },
  or: { marginHorizontal: 12, color: '#9CA3AF', fontSize: 14, fontWeight: '600' },
  loading: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  loadingText: { color: '#3f3a4c', fontWeight: '700' },
  error: { color: '#9f1239', fontWeight: '700' },
  terms: {
    borderWidth: 1,
    borderColor: '#e6e1f0',
    borderRadius: 14,
    padding: 12,
    gap: 10,
    backgroundColor: '#faf8ff',
  },
  termsTitle: { color: '#1F2937', fontWeight: '700' },
  termsRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: '#6d28d9',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  checkboxOn: { backgroundColor: '#6d28d9' },
  tick: { color: '#fff', fontWeight: '800', fontSize: 14 },
  termsButton: {
    backgroundColor: '#6d28d9',
    borderRadius: 12,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  termsButtonText: { color: '#fff', fontWeight: '800' },
  caption: { color: '#64748B', fontWeight: '600', textAlign: 'center' },
});
