import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../../constants/Colors';
import { Breakpoints } from '../../constants/designTokens';
import { useColorScheme } from '../../hooks/useColorScheme';
import { useViewportWidth } from '../../hooks/useResponsive';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../contexts/AuthContext';
import { useLocale } from '../../contexts/LocaleContext';
export default function TabsLayout() {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const palette = Colors[scheme];
  const insets = useSafeAreaInsets();
  const width = useViewportWidth();
  const desktopNav = width >= Breakpoints.desktop;
  const { user } = useAuth();
  const { t } = useLocale();
  const isTeamAccount = user?.role === 'business_owner' || user?.role === 'staff';

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: palette.tabIconSelected,
        tabBarInactiveTintColor: palette.tabIconDefault,
        headerShown: false,
        tabBarHideOnKeyboard: true,
        tabBarLabelStyle: {
          fontSize: 13,
          fontWeight: '700',
          marginTop: 2,
          lineHeight: 16,
        },
        tabBarItemStyle: {
          paddingTop: 0,
        },
        tabBarStyle: {
          backgroundColor: palette.card,
          borderTopWidth: 1,
          borderTopColor: palette.border,
          // The navigator's own item padding plus a 25px icon leaves the label
          // an 8px box (overflow hidden) when the bar is only 58px. Keep the
          // label line fully inside the bar on web and on phones with a home indicator.
          paddingTop: 6,
          paddingBottom: Math.max(insets.bottom, 8),
          height: 72 + Math.max(insets.bottom, 8),
          ...(desktopNav
            ? {
                maxWidth: 720,
                width: '100%',
                alignSelf: 'center' as const,
                marginBottom: 16,
                borderRadius: 18,
                borderWidth: 1,
                // Undo the navigator's left/right 0 so the bar can sit in a
                // centered dock instead of stretching across a wide window.
                left: 'auto' as const,
                right: 'auto' as const,
                start: 'auto' as const,
                end: 'auto' as const,
              }
            : null),
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: isTeamAccount
            ? (user?.role === 'staff' ? t('tabs.mySchedule') : t('tabs.dashboard'))
            : t('tabs.home'),
          tabBarIcon: ({ color, size }) => <Ionicons name={isTeamAccount ? 'grid' : 'home'} size={size} color={typeof color === 'string' ? color : '#64748B'} />,
        }}
      />
      <Tabs.Screen
        name="favorites"
        options={{
          title: t('tabs.favorites'),
          href: isTeamAccount ? null : undefined,
          tabBarIcon: ({ color, size }) => <Ionicons name="heart" size={size} color={typeof color === 'string' ? color : '#64748B'} />,
        }}
      />
      <Tabs.Screen
        name="appointments"
        options={{
          title: t('tabs.appointments'),
          href: isTeamAccount ? null : undefined,
          tabBarIcon: ({ color, size }) => <Ionicons name="calendar" size={size} color={typeof color === 'string' ? color : '#64748B'} />,
        }}
      />
      <Tabs.Screen
        name="map"
        options={{
          title: t('tabs.map'),
          href: isTeamAccount ? null : undefined,
          tabBarIcon: ({ color, size }) => <Ionicons name="map" size={size} color={typeof color === 'string' ? color : '#64748B'} />,
        }}
      />
      <Tabs.Screen
        name="account"
        options={{
          title: t('tabs.account'),
          tabBarIcon: ({ color, size }) => <Ionicons name="person" size={size} color={typeof color === 'string' ? color : '#64748B'} />,
        }}
      />
    </Tabs>
  );
}
