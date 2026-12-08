import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Seo } from '../../components/Seo';
import { WebPage } from '../../components/web/WebShell';
import { SocialAuthSection } from '../../components/auth/SocialAuthSection';
import { useAuth } from '../../contexts/AuthContext';
import { useLocale } from '../../contexts/LocaleContext';
import { copy } from '../../web-landing/locale';
import { getApiErrorPayload } from '../../api/errors';
import { destinationAfterLogin } from '../../utils/destinationAfterLogin';
import { consumeGoogleAuthError } from '../../utils/googleRedirect';
import { sanitizeInternalPath } from '../../utils/safeUrl';

export default function WebLogin() {
  const router = useRouter();
  const params = useLocalSearchParams<{ next?: string | string[] }>();
  const nextRaw = Array.isArray(params.next) ? params.next[0] : params.next;
  const afterLogin = sanitizeInternalPath(nextRaw) || '/home';
  const { login } = useAuth();
  const { language } = useLocale();
  const text = (key: string) => copy(language, key);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const message = consumeGoogleAuthError(window.sessionStorage);
    if (!message) return undefined;
    const timer = window.setTimeout(() => setError(message), 0);
    return () => window.clearTimeout(timer);
  }, []);

  const submit = async () => {
    if (!username.trim() || !password) {
      setError(text('login.missing'));
      return;
    }
    setLoading(true);
    setError('');
    try {
      const signedIn = await login({ username: username.trim(), password }, remember);
      router.replace(destinationAfterLogin(signedIn, afterLogin, 'web') as never);
    } catch (err: unknown) {
      const payload = getApiErrorPayload(err);
      setError(payload.code === 'EMAIL_NOT_VERIFIED'
        ? text('login.inactive')
        : payload.message || text('login.failed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <WebPage title={text('login.title')} lede={text('login.lede')}>
      <Seo title={text('login.title')} description={text('login.lede')} path="/login" />
      <View style={styles.card}>
        {error ? <Text testID="login-error" style={styles.error}>{error}</Text> : null}
        <Input
          label={text('login.user')}
          value={username}
          onChangeText={setUsername}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          textContentType="username"
        />
        <Input
          label={text('login.password')}
          value={password}
          onChangeText={setPassword}
          isPassword
          textContentType="password"
          onSubmitEditing={() => { void submit(); }}
        />
        <View style={styles.row}>
          <Text style={styles.remember}>{text('login.remember')}</Text>
          <Pressable
            testID="remember-switch"
            accessibilityRole="switch"
            accessibilityLabel={text('login.remember')}
            accessibilityState={{ checked: remember }}
            onPress={() => setRemember((value) => !value)}
            style={[styles.switchTrack, remember ? styles.switchOn : styles.switchOff]}
          >
            <View style={[styles.switchKnob, remember ? styles.switchKnobOn : null]}>
              {remember ? <Text style={styles.switchMark}>✓</Text> : null}
            </View>
          </Pressable>
        </View>
        <Button
          title={text('login.title')}
          onPress={() => { void submit(); }}
          loading={loading}
          style={{ backgroundColor: '#6d28d9' }}
          textStyle={{ color: '#fff' }}
        />
        <SocialAuthSection remember={remember} nextPath={afterLogin} />
        <Link href="/forgot-password" style={styles.secondary}>{text('login.forgot')}</Link>
        <Pressable onPress={() => router.push('/register' as never)}>
          <Text style={styles.secondary}>{text('login.noAccount')} <Text style={styles.strong}>{text('login.register')}</Text></Text>
        </Pressable>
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
    gap: 8,
  },
  error: { color: '#9f1239', fontWeight: '700', marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  remember: { fontWeight: '700', color: '#3f3a4c' },
  switchTrack: { width: 52, height: 32, borderRadius: 16, padding: 3, flexDirection: 'row', alignItems: 'center' },
  switchOff: { backgroundColor: '#d9d3e6', borderWidth: 1, borderColor: '#8b849c' },
  switchOn: { backgroundColor: '#6d28d9', borderWidth: 1, borderColor: '#4c1d95' },
  switchKnob: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#4c1d95',
    alignItems: 'center',
    justifyContent: 'center',
  },
  switchKnobOn: { marginLeft: 'auto' },
  switchMark: { color: '#4c1d95', fontWeight: '800', fontSize: 14, lineHeight: 16 },
  secondary: { marginTop: 12, color: '#6d28d9', fontWeight: '700' },
  strong: { fontWeight: '800' },
});
