import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../../constants/Colors';
import { useColorScheme } from '../../hooks/useColorScheme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../contexts/AuthContext';
import { useLocale } from '../../contexts/LocaleContext';
export default function TabsLayout() {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const palette = Colors[scheme];
  const insets = useSafeAreaInsets();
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
          fontSize: 11,
          fontWeight: '700',
          marginTop: 1,
          lineHeight: 14,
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
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: isTeamAccount
            ? (user?.role === 'staff' ? t('tabs.mySchedule') : t('tabs.dashboard'))
            : t('tabs.home'),
          tabBarIcon: ({ color, size }) => <Ionicons name={isTeamAccount ? 'grid' : 'home'} size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="favorites"
        options={{
          title: t('tabs.favorites'),
          href: isTeamAccount ? null : undefined,
          tabBarIcon: ({ color, size }) => <Ionicons name="heart" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="appointments"
        options={{
          title: t('tabs.appointments'),
          href: isTeamAccount ? null : undefined,
          tabBarIcon: ({ color, size }) => <Ionicons name="calendar" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="map"
        options={{
          title: t('tabs.map'),
          href: isTeamAccount ? null : undefined,
          tabBarIcon: ({ color, size }) => <Ionicons name="map" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="account"
        options={{
          title: t('tabs.account'),
          tabBarIcon: ({ color, size }) => <Ionicons name="person" size={size} color={color} />,
        }}
      />
    </Tabs>
  );
}
