import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import { useAuth } from '../contexts/AuthContext';

export default function Index() {
  const router = useRouter();
  const pathname = usePathname();
  const { isLoggedIn, isLoading } = useAuth();
  const redirected = useRef(false);

  useEffect(() => {
    if (Platform.OS === 'web') {
      const pageKind = typeof document !== 'undefined'
        ? document.querySelector('meta[name="sessly-page"]')?.getAttribute('content')
        : null;
      // Production `/` is the static marketplace. Inside the exported app shell,
      // a client transition to `/` should load that document instead of login.
      if (pageKind === 'app-shell' && typeof window !== 'undefined') {
        window.location.replace('/');
        return;
      }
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