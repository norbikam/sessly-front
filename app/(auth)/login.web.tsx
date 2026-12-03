import { useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Seo } from '../../components/Seo';
import { WebPage } from '../../components/web/WebShell';
import { useAuth } from '../../contexts/AuthContext';
import { getApiErrorPayload } from '../../api/errors';
import { sanitizeInternalPath } from '../../utils/safeUrl';

export default function WebLogin() {
  const router = useRouter();
  const params = useLocalSearchParams<{ next?: string | string[] }>();
  const nextRaw = Array.isArray(params.next) ? params.next[0] : params.next;
  const afterLogin = sanitizeInternalPath(nextRaw) || '/home';
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    if (!username.trim() || !password) {
      setError('Wpisz e-mail albo nazwę użytkownika i hasło.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await login({ username: username.trim(), password }, remember);
      router.replace(afterLogin as never);
    } catch (err: unknown) {
      const payload = getApiErrorPayload(err);
      setError(payload.code === 'EMAIL_NOT_VERIFIED'
        ? 'Konto nie jest jeszcze aktywne. Sprawdź e-mail i wpisz kod.'
        : payload.message || 'Nie udało się zalogować. Sprawdź dane i spróbuj ponownie.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <WebPage title="Zaloguj się" lede="Wracasz do wizyt, ulubionych i rezerwacji.">
      <Seo title="Zaloguj się" description="Zaloguj się do Sessly, aby rezerwować wizyty i zarządzać kontem." path="/login" />
      <View style={styles.card}>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Input
          label="E-mail lub nazwa użytkownika"
          value={username}
          onChangeText={setUsername}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          textContentType="username"
        />
        <Input
          label="Hasło"
          value={password}
          onChangeText={setPassword}
          isPassword
          textContentType="password"
          onSubmitEditing={() => { void submit(); }}
        />
        <View style={styles.row}>
          <Text style={styles.remember}>Zapamiętaj mnie</Text>
          <Switch value={remember} onValueChange={setRemember} trackColor={{ true: '#6d28d9', false: '#e6e1f0' }} />
        </View>
        <Button title="Zaloguj się" onPress={() => { void submit(); }} loading={loading} />
        <Link href="/forgot-password" style={styles.secondary}>Nie pamiętam hasła</Link>
        <Pressable onPress={() => router.push('/register' as never)}>
          <Text style={styles.secondary}>Nie masz konta? <Text style={styles.strong}>Załóż konto</Text></Text>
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
  secondary: { marginTop: 12, color: '#6d28d9', fontWeight: '700' },
  strong: { fontWeight: '800' },
});
