import { Stack, usePathname } from 'expo-router';
import { View } from 'react-native';
import { RequireAuth } from '../../components/RequireAuth';
import { isOwnerBusinessPath } from '../../utils/securityPolicy';

export default function WebBusinessLayout() {
  const pathname = usePathname();
  const guarded = isOwnerBusinessPath(pathname);
  return (
    <RequireAuth enabled={guarded} teamOnly>
      <View style={{ flex: 1 }}>
        <Stack screenOptions={{ headerShown: false }} />
      </View>
    </RequireAuth>
  );
}
