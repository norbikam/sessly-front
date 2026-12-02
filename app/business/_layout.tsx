import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { Stack, usePathname, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { RequireAuth } from '../../components/RequireAuth';
import Colors from '../../constants/Colors';
import { Breakpoints } from '../../constants/designTokens';
import { useViewportWidth } from '../../hooks/useResponsive';
import { isOwnerBusinessPath } from '../../utils/securityPolicy';

export default function BusinessLayout() {
  const pathname = usePathname();
  const router = useRouter();
  const desktop = useViewportWidth() >= Breakpoints.desktop;

  const guarded = isOwnerBusinessPath(pathname);
  const showEscape = Platform.OS === 'web' && guarded;

  return (
    <View style={styles.root}>
      <RequireAuth enabled={guarded} teamOnly>
        <Stack screenOptions={{ headerShown: false }} />
      </RequireAuth>
      {showEscape ? (
        <View style={[styles.escapeBar, desktop && styles.escapeBarDesktop]}>
          <TouchableOpacity
            style={styles.escapeBtn}
            onPress={() => router.replace('/(tabs)' as any)}
            accessibilityLabel="Wróć do panelu"
          >
            <Ionicons name="grid-outline" size={18} color={Colors.light.accent} />
            <Text style={styles.escapeText}>Panel</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.escapeBtn}
            onPress={() => router.replace('/(tabs)/account' as any)}
            accessibilityLabel="Konto"
          >
            <Ionicons name="person-outline" size={18} color={Colors.light.accent} />
            <Text style={styles.escapeText}>Konto</Text>
          </TouchableOpacity>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  escapeBar: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    backgroundColor: '#fff',
  },
  escapeBarDesktop: {
    maxWidth: 720,
    width: '100%',
    alignSelf: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 18,
  },
  escapeBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#F5F3FF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  escapeText: { color: Colors.light.accent, fontWeight: '800', fontSize: 14 },
});
