import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { Link } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import { useFavorites } from '../../contexts/FavoritesContext';
import { Seo } from '../../components/Seo';
import { SalonCard, salonCardFromBusiness } from '../../components/web/SalonCard';
import { WebPage } from '../../components/web/WebShell';
import { ClientOnly } from '../../components/web/ClientOnly';

export default function WebFavorites() {
  const { isLoggedIn, isLoading } = useAuth();
  const { favoritesData, toggleFavorite, loading, error, refreshFavorites } = useFavorites();

  return (
    <ClientOnly>
    <WebPage title="Ulubione" lede="Salony, do których chcesz wracać.">
      <Seo title="Ulubione" description="Zapisane salony w Sessly." path="/favorites" noindex />
      {isLoading || (isLoggedIn && loading && favoritesData.length === 0) ? (
        <ActivityIndicator color="#6d28d9" style={{ marginTop: 28 }} />
      ) : !isLoggedIn ? (
        <View style={{ marginTop: 20, gap: 12 }}>
          <Text style={{ color: '#3f3a4c', fontWeight: '600', fontSize: 16 }}>
            Zaloguj się, aby zapisywać salony i mieć je pod ręką na każdym urządzeniu.
          </Text>
          <Link href={{ pathname: '/login', params: { next: '/favorites' } }} style={{ color: '#6d28d9', fontWeight: '800' }}>
            Zaloguj się
          </Link>
        </View>
      ) : (
        <View style={{ marginTop: 18, gap: 12 }}>
          {error ? (
            <Pressable onPress={() => { void refreshFavorites(); }}>
              <Text style={{ color: '#9f1239', fontWeight: '700' }}>{error} — spróbuj ponownie</Text>
            </Pressable>
          ) : null}
          {favoritesData.length === 0 ? (
            <Text style={{ color: '#3f3a4c', fontWeight: '600' }}>
              Nie masz jeszcze ulubionych. Serduszko przy salonie zapisze go tutaj.
            </Text>
          ) : (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
              {favoritesData.map((item) => (
                <SalonCard
                  key={item.id}
                  salon={salonCardFromBusiness(item)}
                  favorite
                  onToggleFavorite={() => { void toggleFavorite(item); }}
                />
              ))}
            </View>
          )}
        </View>
      )}
    </WebPage>
    </ClientOnly>
  );
}
