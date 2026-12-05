import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, Text, View } from 'react-native';
import Constants from 'expo-constants';

type GoogleModule = typeof import('@react-native-google-signin/google-signin');

type Props = {
  disabled?: boolean;
  onCredential: (idToken: string, nonce: string) => void;
  onError: (message: string) => void;
};

function inExpoGo(): boolean {
  return Constants.executionEnvironment === 'storeClient';
}

/**
 * Native Google sign-in. The module is not in Expo Go; store and dev-client
 * builds produced by EAS include it.
 */
export function GoogleSignInSlot({ disabled, onCredential, onError }: Props) {
  const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || '';
  const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || '';
  const configured = Platform.OS === 'ios' ? Boolean(iosClientId) : Boolean(webClientId);
  const [mod, setMod] = useState<GoogleModule | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!configured || inExpoGo()) return undefined;
    let cancelled = false;
    import('@react-native-google-signin/google-signin')
      .then((loaded) => {
        if (cancelled) return;
        loaded.GoogleSignin.configure({
          webClientId: webClientId || undefined,
          iosClientId: iosClientId || undefined,
          offlineAccess: false,
          scopes: ['email', 'profile'],
        });
        setMod(loaded);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [configured, iosClientId, webClientId]);

  if (!configured) return null;
  if (inExpoGo()) {
    if (!__DEV__) return null;
    return (
      <Text style={styles.note}>
        Logowanie Google w aplikacji wymaga kompilacji EAS — Expo Go go nie zawiera.
      </Text>
    );
  }
  if (failed) {
    return <Text style={styles.note}>Logowanie Google jest niedostępne w tej kompilacji.</Text>;
  }
  if (!mod) return <ActivityIndicator color="#6d28d9" style={styles.spinner} />;

  const { GoogleSignin, GoogleSigninButton, isErrorWithCode, statusCodes } = mod;
  const press = async () => {
    if (disabled) return;
    try {
      if (Platform.OS === 'android') {
        await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      }
      const result = await GoogleSignin.signIn();
      if (result.type !== 'success') return;
      const idToken = result.data.idToken;
      if (!idToken) {
        onError('Google nie zwrócił potwierdzenia logowania. Sprawdź identyfikatory klienta.');
        return;
      }
      onCredential(idToken, '');
    } catch (error) {
      if (isErrorWithCode(error) && error.code === statusCodes.SIGN_IN_CANCELLED) return;
      if (isErrorWithCode(error) && error.code === statusCodes.IN_PROGRESS) return;
      onError('Nie udało się otworzyć logowania Google.');
    }
  };

  return (
    <View testID="google-sign-in" style={{ width: '100%', opacity: disabled ? 0.6 : 1 }} pointerEvents={disabled ? 'none' : 'auto'}>
      <GoogleSigninButton
        size={GoogleSigninButton.Size.Wide}
        color={GoogleSigninButton.Color.Light}
        disabled={disabled}
        onPress={() => { void press(); }}
        style={styles.button}
        accessibilityLabel="Kontynuuj z Google"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  button: { width: '100%', height: 48 },
  note: { color: '#64748B', fontSize: 13, lineHeight: 18 },
  spinner: { marginVertical: 8 },
});
