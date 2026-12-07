import { createElement, useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { usePathname } from 'expo-router';
import { createNonce } from '../../utils/socialAuth';
import {
  GOOGLE_CONTINUE_LABEL,
  beginGoogleRedirect,
  googleReturnPath,
  prefersGoogleRedirect,
} from '../../utils/googleRedirect';

const SCRIPT = 'https://accounts.google.com/gsi/client?hl=pl';

function GoogleMark() {
  return createElement(
    'svg',
    { width: 18, height: 18, viewBox: '0 0 48 48', 'aria-hidden': true, focusable: 'false', style: { width: 18, height: 18, flexShrink: 0 } },
    createElement('path', { fill: '#EA4335', d: 'M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z' }),
    createElement('path', { fill: '#4285F4', d: 'M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z' }),
    createElement('path', { fill: '#FBBC05', d: 'M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z' }),
    createElement('path', { fill: '#34A853', d: 'M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z' }),
  );
}

type GoogleAccounts = {
  accounts: {
    id: {
      initialize: (config: Record<string, unknown>) => void;
      renderButton: (parent: HTMLElement, options: Record<string, unknown>) => void;
    };
  };
};

type Mode = 'pending' | 'redirect' | 'popup';

function gis(): GoogleAccounts | undefined {
  if (typeof window === 'undefined') return undefined;
  return (window as Window & { google?: GoogleAccounts }).google;
}

function loadGis(): Promise<void> {
  if (gis()?.accounts?.id) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const existing = document.querySelector('script[data-sessly-gis="1"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('gis')), { once: true });
      if (gis()?.accounts?.id) resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = SCRIPT;
    script.async = true;
    script.defer = true;
    script.dataset.sesslyGis = '1';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('gis'));
    document.head.appendChild(script);
  });
}

type Props = {
  disabled?: boolean;
  remember?: boolean;
  nextPath?: string | null;
  onCredential: (idToken: string, nonce: string) => void;
  onError: (message: string) => void;
};

function RedirectButton({
  disabled,
  onPress,
}: {
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      testID="google-sign-in"
      accessibilityRole="button"
      accessibilityLabel={GOOGLE_CONTINUE_LABEL}
      disabled={disabled}
      onPress={onPress}
      style={[styles.button, disabled ? styles.disabled : null]}
    >
      <GoogleMark />
      <Text style={styles.label}>{GOOGLE_CONTINUE_LABEL}</Text>
    </Pressable>
  );
}

/**
 * Chromium keeps the Google Identity Services popup. iOS Safari and WebKit
 * never open that popup (the tap hits Google's iframe), so they navigate
 * the page to Google instead.
 */
export function GoogleSignInSlot({ disabled, remember = true, nextPath, onCredential, onError }: Props) {
  const clientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || '';
  const pathname = usePathname();
  const host = useRef<HTMLElement | null>(null);
  const onCredentialRef = useRef(onCredential);
  const onErrorRef = useRef(onError);
  const disabledRef = useRef(disabled);
  const [mode, setMode] = useState<Mode>('pending');

  useEffect(() => {
    onCredentialRef.current = onCredential;
    onErrorRef.current = onError;
    disabledRef.current = disabled;
  });

  useEffect(() => {
    if (Platform.OS !== 'web' || !clientId) return undefined;
    const next: Mode = typeof navigator === 'undefined'
      ? 'popup'
      : prefersGoogleRedirect({
        userAgent: navigator.userAgent,
        platform: navigator.platform,
        maxTouchPoints: navigator.maxTouchPoints,
      }) ? 'redirect' : 'popup';
    const timer = setTimeout(() => setMode(next), 0);
    return () => clearTimeout(timer);
  }, [clientId]);

  useEffect(() => {
    if (Platform.OS !== 'web' || !clientId || mode !== 'popup') return undefined;
    let cancelled = false;
    let nonce = '';
    try {
      nonce = createNonce();
    } catch {
      onErrorRef.current('Nie udało się przygotować logowania Google.');
      return undefined;
    }
    loadGis()
      .then(() => {
        const google = gis();
        const node = host.current as unknown as HTMLElement | null;
        if (cancelled || !google || !node) return;
        google.accounts.id.initialize({
          client_id: clientId,
          nonce,
          auto_select: false,
          cancel_on_tap_outside: true,
          use_fedcm_for_prompt: false,
          callback: (response: { credential?: string }) => {
            if (disabledRef.current) return;
            if (response?.credential) onCredentialRef.current(response.credential, nonce);
            else onErrorRef.current('Nie udało się pobrać potwierdzenia Google.');
          },
        });
        node.replaceChildren();
        const width = Math.min(400, Math.max(240, node.clientWidth || 320));
        google.accounts.id.renderButton(node, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text: 'continue_with',
          shape: 'rectangular',
          logo_alignment: 'left',
          width,
        });
      })
      .catch(() => {
        if (!cancelled) onErrorRef.current('Nie udało się wczytać logowania Google.');
      });
    return () => {
      cancelled = true;
    };
  }, [clientId, mode]);

  const startRedirect = () => {
    if (disabled || typeof window === 'undefined') return;
    try {
      const url = beginGoogleRedirect({
        clientId,
        origin: window.location.origin,
        remember,
        nextPath,
        returnPath: googleReturnPath(pathname),
        storage: window.sessionStorage,
      });
      window.location.assign(url);
    } catch {
      onError('Nie udało się przygotować logowania Google.');
    }
  };

  if (!clientId) return null;
  if (mode === 'redirect') {
    return <RedirectButton disabled={disabled} onPress={startRedirect} />;
  }
  if (mode === 'pending') {
    return <View testID="google-sign-in" style={styles.slot} />;
  }
  return (
    <View
      ref={(node) => { host.current = node as unknown as HTMLElement | null; }}
      testID="google-sign-in"
      accessibilityLabel={GOOGLE_CONTINUE_LABEL}
      style={[styles.slot, disabled ? styles.disabled : null]}
      pointerEvents={disabled ? 'none' : 'auto'}
    />
  );
}

const styles = StyleSheet.create({
  slot: { minHeight: 44, width: '100%' },
  button: {
    width: '100%',
    minHeight: 44,
    maxWidth: '100%',
    borderWidth: 1,
    borderColor: '#747775',
    borderRadius: 4,
    backgroundColor: '#fff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  disabled: { opacity: 0.6 },
  label: {
    color: '#1f1f1f',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
    flexShrink: 1,
    textAlign: 'center',
  },
});
