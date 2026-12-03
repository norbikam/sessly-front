import { Stack } from 'expo-router';
import { RequireAuth } from '../../components/RequireAuth';

export default function AppointmentLayout() {
  return (
    <RequireAuth>
      <Stack screenOptions={{ headerShown: false }} />
    </RequireAuth>
  );
}
