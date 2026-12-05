import { useEffect, useRef } from 'react';
import { Platform, View } from 'react-native';
import { createNonce } from '../../utils/socialAuth';

const SCRIPT = 'https://accounts.google.com/gsi/client?hl=pl';

type GoogleAccounts = {
  accounts: {
    id: {
      initialize: (config: Record<string, unknown>) => void;
      renderButton: (parent: HTMLElement, options: Record<string, unknown>) => void;
    };
  };
};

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
  onCredential: (idToken: string, nonce: string) => void;
  onError: (message: string) => void;
};

/** Official Google Identity Services button. Hidden when the web client id is unset. */
export function GoogleSignInSlot({ disabled, onCredential, onError }: Props) {
  const clientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || '';
  const host = useRef<HTMLElement | null>(null);
  const onCredentialRef = useRef(onCredential);
  const onErrorRef = useRef(onError);
  const disabledRef = useRef(disabled);

  useEffect(() => {
    onCredentialRef.current = onCredential;
    onErrorRef.current = onError;
    disabledRef.current = disabled;
  });

  useEffect(() => {
    if (Platform.OS !== 'web' || !clientId) return undefined;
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
  }, [clientId]);

  if (!clientId) return null;
  return (
    <View
      ref={(node) => { host.current = node as unknown as HTMLElement | null; }}
      testID="google-sign-in"
      accessibilityLabel="Kontynuuj z Google"
      style={{ minHeight: 44, width: '100%', opacity: disabled ? 0.6 : 1 }}
      pointerEvents={disabled ? 'none' : 'auto'}
    />
  );
}
