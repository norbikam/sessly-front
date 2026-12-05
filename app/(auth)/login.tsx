import React, { useRef, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  Platform, TouchableOpacity, ActivityIndicator,
  Keyboard,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { RemoteImage as Image } from '../../components/RemoteImage';
import { goBackToApp } from '../../utils/navigation';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '../../components/ui/Button';
import AppSwitch from '../../components/ui/AppSwitch';
import { Input } from '../../components/ui/Input';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Colors from '../../constants/Colors';
import { useLocale } from '../../contexts/LocaleContext';
import { useResponsive } from '../../hooks/useResponsive';
import { getApiErrorPayload } from '../../api/errors';
import { askPassword } from '../../utils/feedback';
import { Seo } from '../../components/Seo';
import { SocialAuthSection } from '../../components/auth/SocialAuthSection';
import { destinationAfterLogin } from '../../utils/destinationAfterLogin';
import { sanitizeInternalPath } from '../../utils/safeUrl';

export default function LoginScreen() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [needsVerification, setNeedsVerification] = useState(false);
  const [rememberLogin, setRememberLogin] = useState(true);
  const [switchingAccount, setSwitchingAccount] = useState<string | null>(null);

  const usernameRef = useRef<{ focus?: () => void } | null>(null);
  const passwordRef = useRef<{ focus?: () => void } | null>(null);

  const { login, savedAccounts, switchAccount, removeSavedAccount } = useAuth();
  const { t } = useLocale();
  const router = useRouter();
  const params = useLocalSearchParams<{ next?: string | string[] }>();
  const { isDesktopUp: isDesktop } = useResponsive();
  const nextRaw = Array.isArray(params.next) ? params.next[0] : params.next;
  const afterLogin = sanitizeInternalPath(nextRaw) || '/(tabs)';

  const handleLogin = async () => {
    if (!username.trim() || !password) {
      setLoginError('Wypełnij wszystkie pola.');
      return;
    }

    Keyboard.dismiss();
    setLoading(true);
    setLoginError('');
    setNeedsVerification(false);

    try {
      const signedIn = await login({ username: username.trim(), password }, rememberLogin);
      router.replace(destinationAfterLogin(signedIn, afterLogin, 'native') as never);
    } catch (error: any) {
      const payload = getApiErrorPayload(error);
      let errorMessage = payload.message || error?.message || 'Nieprawidłowa nazwa użytkownika lub hasło';
      if (payload.code === 'EMAIL_NOT_VERIFIED') {
        errorMessage = 'Konto nieaktywne. Sprawdź e-mail, aby aktywować profil.';
        setNeedsVerification(true);
      }
      if (!error?.response) {
        errorMessage = payload.message && !/port 8000/i.test(payload.message)
          ? payload.message
          : 'Brak połączenia z serwerem. Sprawdź internet i spróbuj ponownie.';
      }
      setLoginError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleAccountSwitch = async (accountId: string) => {
    try {
      setSwitchingAccount(accountId);
      setLoginError('');
      let password: string | undefined;
      if (Platform.OS === 'web') {
        const entered = await askPassword({
          title: 'Przełącz konto',
          message: 'Na stronie podaj hasło tego konta. Zapisane tokeny nie wystarczą.',
        });
        if (!entered) return;
        password = entered;
      }
      const account = savedAccounts.find((item) => item.id === accountId);
      await switchAccount(accountId, password);
      router.replace(destinationAfterLogin(account?.user || {}, afterLogin, 'native') as never);
    } catch (error: any) {
      setLoginError(error?.message || 'Nie udało się przełączyć konta.');
    } finally {
      setSwitchingAccount(null);
    }
  };

  return (
    <View style={styles.container}>
      <Seo
        title="Zaloguj się"
        description="Zaloguj się do Sessly, aby rezerwować wizyty i zarządzać kontem salonu."
        path="/login"
      />
      <StatusBar style="light" />

      <LinearGradient
        colors={['#8B5CF6', '#7C3AED']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.backgroundGradient}
      >
        <View style={[styles.decorCircle, styles.circle1]} />
        <View style={[styles.decorCircle, styles.circle2]} />
      </LinearGradient>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="none"
        showsVerticalScrollIndicator={false}
        bounces={false}
        automaticallyAdjustKeyboardInsets
      >
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => goBackToApp(router, '/(tabs)')}
        >
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>

        <View style={styles.logoSection}>
          <Image
            source={require('../../assets/images/sessly-mark.png')}
            style={styles.logoImage}
            contentFit="contain"
            transition={0}
          />
          <Text style={styles.appName}>Sessly</Text>
          <Text style={styles.tagline}>{t('auth.tagline')}</Text>
        </View>

        <View style={[styles.card, isDesktop && styles.cardDesktop]}>
          <View style={styles.cardHeader}>
            <Text style={styles.title}>{t('auth.welcomeBack')}</Text>
            <Text style={styles.subtitle}>{t('auth.loginSubtitle')}</Text>
          </View>

          {loginError ? (
            <View style={styles.errorBanner}>
              <Ionicons name="alert-circle" size={20} color="#EF4444" />
              <View style={styles.errorContent}>
                <Text style={styles.errorBannerText}>{loginError}</Text>
                {needsVerification ? (
                  <TouchableOpacity onPress={() => router.push({ pathname: '/(auth)/verify-email', params: { email: username.includes('@') ? username : '' } })}>
                    <Text style={styles.verifyLink}>Wpisz kod lub wyślij nowy</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>
          ) : null}

          {savedAccounts.length ? (
            <View style={styles.savedSection}>
              <Text style={styles.savedTitle}>{t('auth.savedAccounts')}</Text>
              {savedAccounts.map((account) => (
                <View key={account.id} style={styles.savedAccount}>
                  <TouchableOpacity style={styles.savedMain} onPress={() => handleAccountSwitch(account.id)}>
                    <View style={styles.savedAvatar}>
                      {account.user.avatar_url ? (
                        <Image
                          source={{ uri: account.user.avatar_url }}
                          style={styles.savedAvatarImage}
                          contentFit="cover"
                        />
                      ) : (
                        <Text style={styles.savedAvatarText}>
                          {(account.user.first_name || account.user.username).slice(0, 1).toUpperCase()}
                        </Text>
                      )}
                    </View>
                    <View style={styles.savedDetails}>
                      <Text style={styles.savedName}>{account.user.first_name || account.user.username}</Text>
                      <Text style={styles.savedRole}>{account.user.role === 'business_owner' ? 'Konto firmowe' : account.user.email}</Text>
                    </View>
                    {switchingAccount === account.id ? <ActivityIndicator color={Colors.light.accent} /> : <Ionicons name="chevron-forward" size={18} color="#64748B" />}
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.forgetButton} onPress={() => removeSavedAccount(account.id)} accessibilityLabel="Usuń zapisane konto">
                    <Ionicons name="close" size={18} color="#94A3B8" />
                  </TouchableOpacity>
                </View>
              ))}
              <View style={styles.savedDivider} />
            </View>
          ) : null}

          <View style={styles.form}>
            <Input
              ref={usernameRef as never}
              label={t('auth.username')}
              placeholder={t('auth.username')}
              value={username}
              onChangeText={(value) => { setUsername(value); setLoginError(''); }}
              icon="person-outline"
              autoCapitalize="none"
              autoComplete="username"
              textContentType="username"
              returnKeyType="next"
              blurOnSubmit={false}
              onSubmitEditing={() => (passwordRef.current as { focus?: () => void } | null)?.focus?.()}
            />

            <Input
              ref={passwordRef as never}
              label={t('auth.password')}
              placeholder={t('auth.password')}
              value={password}
              onChangeText={(value) => { setPassword(value); setLoginError(''); }}
              icon="lock-closed-outline"
              isPassword
              autoComplete="password"
              textContentType="password"
              returnKeyType="done"
              blurOnSubmit
              onSubmitEditing={handleLogin}
            />

            <View style={styles.loginOptions}>
              <View style={styles.rememberRow}>
                <AppSwitch
                  value={rememberLogin}
                  onValueChange={setRememberLogin}
                  trackColor={{ false: '#E5E5EA', true: '#6d28d9' }}
                  accessibilityLabel="Zapamiętaj mnie"
                />
                <Text style={styles.rememberText}>{t('auth.remember')}</Text>
              </View>
              <TouchableOpacity onPress={() => router.push('/(auth)/forgot-password')}>
                <Text style={styles.forgotLink}>Zapomniałem hasła</Text>
              </TouchableOpacity>
            </View>

            <Button
              title={t('auth.signIn')}
              onPress={handleLogin}
              loading={loading}
              style={styles.loginButton}
            />

            <View style={styles.dividerContainer}>
              <View style={styles.divider} />
              <Text style={styles.dividerText}>{t('auth.or')}</Text>
              <View style={styles.divider} />
            </View>

            <SocialAuthSection divider={false} remember={rememberLogin} nextPath={afterLogin} />

            <View style={styles.registerContainer}>
              <Text style={styles.registerText}>{t('auth.noAccount')} </Text>
              <TouchableOpacity onPress={() => router.push('/(auth)/register')}>
                <Text style={styles.registerLink}>{t('auth.register')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#8B5CF6', overflow: 'hidden' },
  backgroundGradient: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, overflow: 'hidden' },
  decorCircle: { position: 'absolute', borderRadius: 1000, backgroundColor: 'rgba(255, 255, 255, 0.08)' },
  circle1: { width: 300, height: 300, top: -100, right: -100 },
  circle2: { width: 200, height: 200, bottom: 80, left: -50 },
  scrollContent: { flexGrow: 1, padding: 20, paddingTop: Platform.OS === 'ios' ? 60 : 40, paddingBottom: 40 },
  backButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255, 255, 255, 0.2)', justifyContent: 'center', alignItems: 'center', marginBottom: 20 },
  logoSection: { alignItems: 'center', marginBottom: 30 },
  logoImage: {
    width: 96,
    height: 96,
    marginBottom: 16,
    borderRadius: 22,
    backgroundColor: 'transparent',
  },
  appName: { fontSize: 36, fontWeight: '900', color: '#fff', letterSpacing: 0.5 },
  tagline: { fontSize: 16, color: 'rgba(255, 255, 255, 0.9)', fontWeight: '500' },
  card: { backgroundColor: '#fff', borderRadius: 28, padding: 24, shadowColor: '#4C1D95', shadowOffset: { width: 0, height: 12 }, shadowOpacity: 0.15, shadowRadius: 20, elevation: 12, width: '100%', maxWidth: 460, alignSelf: 'center' },
  cardDesktop: { maxWidth: 480, padding: 32 },
  cardHeader: { marginBottom: 24 },
  title: { fontSize: 24, fontWeight: '800', color: '#1F2937', marginBottom: 6 },
  subtitle: { fontSize: 14, color: '#64748B', fontWeight: '500' },
  errorBanner: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FEF2F2', padding: 12, borderRadius: 12, marginBottom: 20, gap: 8 },
  errorBannerText: { flex: 1, fontSize: 13, color: '#EF4444', fontWeight: '600' },
  errorContent: { flex: 1 },
  verifyLink: { color: Colors.light.accent, fontWeight: '800', marginTop: 6 },
  form: { width: '100%' },
  loginOptions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: -6, marginBottom: 22 },
  rememberRow: { flexDirection: 'row', alignItems: 'center', gap: 7, flexShrink: 1 },
  rememberText: { color: '#475569', fontSize: 13, fontWeight: '600' },
  forgotLink: { color: Colors.light.accent, fontSize: 13, fontWeight: '800' },
  savedSection: { marginBottom: 16 },
  savedTitle: { color: '#334155', fontSize: 13, fontWeight: '800', marginBottom: 8 },
  savedAccount: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8FAFC', borderRadius: 14, marginBottom: 8 },
  savedMain: { flex: 1, flexDirection: 'row', alignItems: 'center', padding: 10 },
  savedAvatar: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#EDE9FE',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  savedAvatarImage: { width: 38, height: 38 },
  savedAvatarText: { color: Colors.light.accent, fontWeight: '900' },
  savedDetails: { flex: 1, marginLeft: 10 },
  savedName: { color: '#1E293B', fontWeight: '800', fontSize: 14 },
  savedRole: { color: '#64748B', fontSize: 12, marginTop: 2 },
  forgetButton: { padding: 12 },
  savedDivider: { height: 1, backgroundColor: '#E2E8F0', marginTop: 8 },
  loginButton: { backgroundColor: Colors.light.accent, borderRadius: 16, height: 54, shadowColor: Colors.light.accent, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 },
  dividerContainer: { flexDirection: 'row', alignItems: 'center', marginVertical: 24 },
  divider: { flex: 1, height: 1, backgroundColor: '#E5E7EB' },
  dividerText: { marginHorizontal: 16, color: '#9CA3AF', fontSize: 14, fontWeight: '600' },
  registerContainer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  registerText: { color: '#64748B', fontSize: 14, fontWeight: '500' },
  registerLink: { color: Colors.light.accent, fontSize: 14, fontWeight: '800' },
});
