import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import { useAuth } from '../contexts/AuthContext';
import { decideWebEntry } from '../utils/webEntry';

export default function Index() {
  const router = useRouter();
  const pathname = usePathname();
  const { isLoggedIn, isLoading } = useAuth();
  const redirected = useRef(false);

  useEffect(() => {
    if (Platform.OS === 'web') {
      const browserPath = typeof window !== 'undefined' ? window.location.pathname : pathname;
      const decision = decideWebEntry({ isLoading, isLoggedIn, pathname: browserPath });
      // Inner routes, including a refresh served by the shared app shell,
      // stay on the browser URL. Auth is already loaded before this choice.
      if (decision === 'wait' || decision === 'stay') return;
      if (redirected.current) return;
      redirected.current = true;
      if (decision === 'home') {
        router.replace('/home');
        return;
      }
      const pageKind = typeof document !== 'undefined'
        ? document.querySelector('meta[name="sessly-page"]')?.getAttribute('content')
        : null;
      if (pageKind !== 'marketplace' && typeof window !== 'undefined') {
        window.location.replace('/');
      }
      return;
    }

    if (isLoading || redirected.current) return;
    // Stay idle once we leave `/` so remounts do not steal focus from login inputs.
    if (pathname !== '/' && pathname !== '/index') return;

    redirected.current = true;
    const t = setTimeout(() => {
      try {
        if (!isLoggedIn) {
          router.replace('/(auth)/login');
        } else {
          router.replace('/(tabs)');
        }
      } catch (e) {
        redirected.current = false;
        console.log('Deferred navigation error', e);
      }
    }, 50);

    return () => clearTimeout(t);
  }, [isLoggedIn, isLoading, pathname, router]);

  return null;
}