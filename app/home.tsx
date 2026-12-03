import { Redirect } from 'expo-router';

/** Native has no separate website home. Web uses home.web.tsx. */
export default function HomeRoute() {
  return <Redirect href="/(tabs)" />;
}
