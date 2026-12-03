import { Stack } from 'expo-router';
import { View } from 'react-native';
import { RequireAuth } from '../../components/RequireAuth';

export default function WebAccountLayout() {
  return (
    <RequireAuth>
      <View style={{ flex: 1, width: '100%', maxWidth: 880, alignSelf: 'center' }}>
        <Stack screenOptions={{ headerShown: false }} />
      </View>
    </RequireAuth>
  );
}
