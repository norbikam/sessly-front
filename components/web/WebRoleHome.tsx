import { ActivityIndicator, View } from 'react-native';
import { useAuth } from '../../contexts/AuthContext';
import BusinessDashboard from '../../app/business';
import StaffHome from '../../app/business/staff-home';
import { WebHome } from './WebHome';

/** Logged-in customers get the website home. Salon teams keep their panel. */
export function WebRoleHome() {
  const { user, isLoading } = useAuth();
  if (isLoading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color="#6d28d9" />
      </View>
    );
  }
  if (user?.role === 'staff') return <StaffHome />;
  if (user?.role === 'business_owner') return <BusinessDashboard />;
  return <WebHome />;
}
