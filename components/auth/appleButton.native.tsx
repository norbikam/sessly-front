import { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import Constants from 'expo-constants';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
import { createNonce } from '../../utils/socialAuth';

type Props = {
  disabled?: boolean;
  onCredential: (idToken: string, nonce: string, name?: { firstName?: string | null; lastName?: string | null }) => void;
  onError: (message: string) => void;
};

/**
 * Official Sign in with Apple button. Shown on iOS when EXPO_PUBLIC_APPLE_SIGNIN=1,
 * which is also what adds the entitlement at build time.
 */
export function AppleSignInSlot({ disabled, onCredential, onError }: Props) {
  const enabled = process.env.EXPO_PUBLIC_APPLE_SIGNIN === '1';
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    if (Platform.OS !== 'ios' || !enabled) return undefined;
    if (Constants.executionEnvironment === 'storeClient') return undefined;
    let cancelled = false;
    AppleAuthentication.isAvailableAsync()
      .then((ready) => {
        if (!cancelled) setAvailable(ready);
      })
      .catch(() => {
        if (!cancelled) setAvailable(false);
      });
    return () => {
      cancelled = true;
    };
  }, [enabled]);

  if (Platform.OS !== 'ios' || !enabled) return null;
  if (Constants.executionEnvironment === 'storeClient') {
    if (!__DEV__) return null;
    return (
      <Text style={styles.note}>
        Sign in with Apple wymaga kompilacji EAS z identyfikatorem com.sessly.app.
      </Text>
    );
  }
  if (!available) return null;

  const press = async () => {
    if (disabled) return;
    try {
      const nonce = createNonce();
      const hashedNonce = await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        nonce,
      );
      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
        nonce: hashedNonce,
      });
      if (!credential.identityToken) {
        onError('Apple nie zwrócił potwierdzenia logowania.');
        return;
      }
      onCredential(credential.identityToken, nonce, {
        firstName: credential.fullName?.givenName,
        lastName: credential.fullName?.familyName,
      });
    } catch (error) {
      const code = (error as { code?: string }).code;
      if (code === 'ERR_REQUEST_CANCELED') return;
      onError('Nie udało się otworzyć logowania Apple.');
    }
  };

  return (
    <View
      testID="apple-sign-in"
      style={{ width: '100%', opacity: disabled ? 0.6 : 1 }}
      pointerEvents={disabled ? 'none' : 'auto'}
    >
      <AppleAuthentication.AppleAuthenticationButton
        buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
        buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
        cornerRadius={8}
        style={styles.button}
        onPress={() => { void press(); }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  button: { width: '100%', height: 44 },
  note: { color: '#64748B', fontSize: 13, lineHeight: 18 },
});
