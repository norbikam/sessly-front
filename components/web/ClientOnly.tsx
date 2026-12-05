import { useEffect, type ReactNode } from 'react';
import { Text } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import { isTeamRole, panelHome } from '../../utils/accountRole';
import { WebPage } from './WebShell';

/** Client lists are not part of a salon account. */
export function ClientOnly({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const team = !isLoading && isTeamRole(user?.role);
  useEffect(() => {
    if (team) router.replace(panelHome(user?.role) as never);
  }, [team, user?.role, router]);
  if (team) {
    return (
      <WebPage title="Panel salonu" lede="To konto prowadzi salon, więc lista klientów tu nie działa.">
        <Text style={{ marginTop: 12, color: '#3f3a4c', fontWeight: '700' }}>Otwieram panel salonu.</Text>
      </WebPage>
    );
  }
  return children;
}
