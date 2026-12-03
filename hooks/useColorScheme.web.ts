import { useEffect, useState } from 'react';
import { useColorScheme as useRNColorScheme } from 'react-native';

/**
 * First paint matches the server (light). The device scheme is applied after mount.
 */
export function useColorScheme() {
  const [hydrated, setHydrated] = useState(false);
  const colorScheme = useRNColorScheme();
  useEffect(() => {
    setHydrated(true);
  }, []);
  if (!hydrated) return 'light';
  return colorScheme;
}
