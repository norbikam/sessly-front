import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import { useAuth } from '../contexts/AuthContext';
import Colors from '../constants/Colors';
import { pageFill } from '@/constants/webPaper';

type Props = {
  children: React.ReactNode;
  /** Owner and staff tools. Customers are sent back to the tab shell. */
  teamOnly?: boolean;
  /** Public routes inside the same navigator skip the gate. */
  enabled?: boolean;
};

/**
 * Blocks account and business screens until AuthContext has finished
 * reading the session. Unauthenticated visitors go to login with a
 * same-app return path. The API remains the real authorization boundary.
 */
export function RequireAuth({ children, teamOnly = false, enabled = true }: Props) {
  const { user, isLoggedIn, isLoading } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const team =
    user?.role === 'business_owner' || user?.role === 'staff';
  const allowed = !enabled || (isLoggedIn && (!teamOnly || team));

  useEffect(() => {
    if (!enabled || isLoading || allowed) return;
    if (!isLoggedIn) {
      router.replace({
        pathname: '/(auth)/login',
        params: { next: pathname || '/(tabs)' },
      });
      return;
    }
    router.replace('/(tabs)');
  }, [allowed, enabled, isLoading, isLoggedIn, pathname, router]);

  if (enabled && (isLoading || !allowed)) {
    return (
      <View style={styles.gate} accessibilityLabel="Sprawdzanie sesji">
        <ActivityIndicator color={Colors.light.accent} size="large" />
      </View>
    );
  }

  return <>{children}</>;
}

const styles = StyleSheet.create({
  gate: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: pageFill('#F8FAFC'),
  },
});
