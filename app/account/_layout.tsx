import { Stack } from 'expo-router';
import { RequireAuth } from '../../components/RequireAuth';

export default function AccountLayout() {
  return (
    <RequireAuth>
      <Stack screenOptions={{ headerShown: false }} />
    </RequireAuth>
  );
}
