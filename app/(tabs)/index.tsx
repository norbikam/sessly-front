import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { 
  View, 
  Text, 
  FlatList, 
  StyleSheet, 
  TouchableOpacity, 
  RefreshControl, 
  ActivityIndicator,
  Platform,
  Pressable,
  Animated,
  Modal,
} from 'react-native';
import { RemoteImage as Image } from '../../components/RemoteImage';
import { useRouter, useFocusEffect } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import { useFavorites } from '../../contexts/FavoritesContext';
import { searchBusinesses, getBusinessCategories } from '../../api/business';
import { getUserAppointments } from '../../api/appointments';
import { Business } from '../../types/api';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Colors from '../../constants/Colors';
import { useLocale } from '../../contexts/LocaleContext';
import { useResponsive } from '../../hooks/useResponsive';
import SearchBar from '../../components/search/SearchBar';
import CityField from '../../components/search/CityField';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { categoryLabel, visibleCategories } from '../../utils/categories';
import { NotificationBell } from '../../components/ui/NotificationBell';
import { LoginRequiredModal } from '../../components/ui/LoginRequiredModal';
import { Seo } from '../../components/Seo';
import { formatApiError } from '../../api/errors';
import { confirm, notify } from '../../utils/notify';
import { firmWord, serviceWord } from '../../utils/plural';
import { useUserPlace } from '../../hooks/useUserPlace';
import { distanceKm, formatKm, nearestCity } from '../../utils/geo';
import { writeUserPlace } from '../../utils/userPlace';
import { PROMO_PROMPT_BODY, PROMO_PROMPT_TITLE } from '../../constants/legalUi';
import { customerPromoConsents } from '../../api/compliance';
import { updateCurrentUser } from '../../api/auth';
const SORT_KEY = '@sessly_sort_preference';

type SortOption = 'name-asc' | 'name-desc' | 'newest' | 'rating' | 'distance';

const SORT_OPTIONS = [
  { value: 'name-asc' as const, labelKey: 'home.sortNameAsc', icon: 'arrow-up-outline' },
  { value: 'name-desc' as const, labelKey: 'home.sortNameDesc', icon: 'arrow-down-outline' },
  { value: 'newest' as const, labelKey: 'home.sortNewest', icon: 'sparkles-outline' },
  { value: 'rating' as const, labelKey: 'home.sortRating', icon: 'star-outline' },
  { value: 'distance' as const, labelKey: 'home.sortDistance', icon: 'navigate-outline' },
];

function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);
    return () => clearTimeout(handler);
  }, [value, delay]);

  return debouncedValue;
}

function LazyRoleHome({ role }: { role: 'business_owner' | 'staff' }) {
  const [Screen, setScreen] = useState<React.ComponentType | null>(null);
  useEffect(() => {
    let alive = true;
    const loader = role === 'staff' ? import('../business/staff-home') : import('../business');
    void loader.then((mod) => {
      if (alive) setScreen(() => mod.default);
    });
    return () => { alive = false; };
  }, [role]);
  if (!Screen) {
    return (
      <View style={styles.container}>
        <ActivityIndicator style={{ marginTop: 80 }} color={Colors.light.accent} />
      </View>
    );
  }
  return <Screen />;
}

const appointmentLabel = (
  count: number,
  language: string,
  t: (key: string) => string,
) => {
  if (count === 1) return t('home.appointmentOne');
  if (
    language === 'pl'
    && count % 10 >= 2
    && count % 10 <= 4
    && (count % 100 < 10 || count % 100 >= 20)
  ) {
    return t('home.appointmentFew');
  }
  return t('home.appointmentMany');
};

type TranslateFn = (key: string, fallback?: string, vars?: Record<string, string | number>) => string;

function HomeListHeader({
  isLoggedIn,
  firstName,
  username,
  avatarUrl,
  searchQuery,
  onChangeSearch,
  upcomingAppointments,
  categories,
  selectedCategory,
  onSelectCategory,
  loading,
  resultsCount,
  onOpenSort,
  onOpenRanking,
  language,
  t,
  onLogin,
  onAccount,
  onAppointments,
  locationLabel,
  locationBusy,
  onUseLocation,
  cityText,
  onChangeCityText,
  onSearchCity,
  cityNames,
}: {
  isLoggedIn: boolean;
  firstName?: string | null;
  username?: string | null;
  avatarUrl?: string | null;
  searchQuery: string;
  onChangeSearch: (text: string) => void;
  upcomingAppointments: number;
  categories: any[];
  selectedCategory: string;
  onSelectCategory: (value: string) => void;
  loading: boolean;
  resultsCount: number;
  onOpenSort: () => void;
  onOpenRanking: () => void;
  language: string;
  t: TranslateFn;
  onLogin: () => void;
  onAccount: () => void;
  onAppointments: () => void;
  locationLabel: string;
  locationBusy: boolean;
  onUseLocation: () => void;
  cityText: string;
  onChangeCityText: (city: string) => void;
  onSearchCity: (city: string) => void;
  cityNames: string[];
}) {
  return (
    <View style={styles.headerWrapper}>
      <LinearGradient
        colors={['#8B5CF6', '#7C3AED']}
        style={styles.headerGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={styles.headerCircle1} />
        <View style={styles.headerCircle2} />

        <View style={styles.headerTop}>
          <View style={styles.logoContainer}>
            <Image
              source={require('../../assets/images/icon.png')}
              style={styles.logoMark}
              contentFit="contain"
            />
            <Text style={styles.appName}>Sessly</Text>
          </View>

          <View style={styles.headerActions}>
            {isLoggedIn ? <NotificationBell /> : null}
            {isLoggedIn ? (
              <TouchableOpacity style={styles.userBadge} onPress={onAccount}>
                <Text style={styles.userName} numberOfLines={1}>
                  {firstName || username || t('home.profile')}
                </Text>
                {avatarUrl ? (
                  <Image source={{ uri: avatarUrl }} style={styles.avatarImage} contentFit="cover" />
                ) : (
                  <View style={styles.avatarPlaceholder}>
                    <Text style={styles.avatarText}>
                      {(firstName?.[0] || username?.[0] || '?').toUpperCase()}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={styles.loginPill} onPress={onLogin}>
                <Text style={styles.loginPillText}>{t('account.login')}</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        <Text style={styles.greeting}>
          {firstName
            ? t('home.helloName', undefined, { name: firstName })
            : t('home.hello')}
        </Text>
        <Text style={styles.subtitle}>{t('home.subtitle')}</Text>

        <View style={styles.searchContainer}>
          <SearchBar
            value={searchQuery}
            onChangeText={onChangeSearch}
            onClear={() => onChangeSearch('')}
            placeholder={t('home.search')}
          />
        </View>
        <TouchableOpacity style={styles.locatePill} onPress={onUseLocation} disabled={locationBusy} accessibilityRole="button">
          <Ionicons name="locate" size={16} color="#6d28d9" />
          <Text style={styles.locatePillText}>{locationLabel}</Text>
        </TouchableOpacity>

        {isLoggedIn && upcomingAppointments > 0 ? (
          <TouchableOpacity style={styles.upcomingPill} onPress={onAppointments}>
            <Ionicons name="calendar" size={18} color="#fff" />
            <Text style={styles.upcomingText}>
              {t('home.upcoming', undefined, {
                count: upcomingAppointments,
                label: appointmentLabel(upcomingAppointments, language, t),
              })}
            </Text>
            <Ionicons name="chevron-forward" size={16} color="#fff" />
          </TouchableOpacity>
        ) : null}
      </LinearGradient>

      <View style={styles.cityFieldWrap}>
        <Text style={styles.cityFieldLabel}>Miasto</Text>
        <CityField
          value={cityText}
          onChangeText={onChangeCityText}
          onSearch={onSearchCity}
          cities={cityNames}
        />
      </View>

      <View style={styles.categoriesWrapper}>
        <FlatList
          horizontal
          keyboardShouldPersistTaps="handled"
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoriesScroll}
          data={[{ value: 'all', label: t('category.all'), slug: 'all', name: t('category.all') }, ...categories]}
          keyExtractor={(item, index) => item.value || item.slug || String(index)}
          renderItem={({ item }) => {
            const itemValue = item.value || item.slug;
            const itemLabel = categoryLabel(itemValue, language, item.label || item.name);
            const isActive = selectedCategory === itemValue;

            return (
              <TouchableOpacity
                style={[styles.categoryChip, isActive && styles.categoryChipActive]}
                onPress={() => onSelectCategory(itemValue)}
              >
                <Text style={[styles.categoryText, isActive && styles.categoryTextActive]}>{itemLabel}</Text>
              </TouchableOpacity>
            );
          }}
        />
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(248,250,252,0)', '#F8FAFC']}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={styles.categoryFade}
        />
      </View>

      {!loading ? (
        <View style={styles.resultsHeader}>
          <Text style={styles.resultsCount}>
            {t('home.resultsCount', undefined, {
              count: resultsCount,
              label: firmWord(resultsCount, language),
            })}
          </Text>
          <TouchableOpacity onPress={onOpenRanking}>
            <Text style={styles.sortButtonText}>Jak działa kolejność wyników?</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.sortButton} onPress={onOpenSort}>
            <Ionicons name="swap-vertical" size={16} color={Colors.light.accent} />
            <Text style={styles.sortButtonText}>{t('home.sort')}</Text>
          </TouchableOpacity>
        </View>
      ) : null}
    </View>
  );
}

// ANIMACJA LADOWANIA (SKELETON)
function SkeletonCard() {
  const shimmerAnim = useState(new Animated.Value(0))[0];

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(shimmerAnim, { toValue: 1, duration: 1000, useNativeDriver: true }),
        Animated.timing(shimmerAnim, { toValue: 0, duration: 1000, useNativeDriver: true }),
      ])
    ).start();
  }, [shimmerAnim]);

  const opacity = shimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.4, 0.8],
  });

  return (
    <View style={styles.skeletonCard}>
      <Animated.View style={[styles.skeletonImage, { opacity }]} />
      <View style={styles.skeletonContent}>
        <Animated.View style={[styles.skeletonTitle, { opacity }]} />
        <Animated.View style={[styles.skeletonSubtitle, { opacity }]} />
        <View style={styles.skeletonRow}>
          <Animated.View style={[styles.skeletonBadge, { opacity }]} />
        </View>
      </View>
    </View>
  );
}

// ANIMOWANE SERDUSZKO ULUBIONYCH
function AnimatedHeart({ isFavorite, onPress }: { isFavorite: boolean; onPress: () => void }) {
  const scale = useState(new Animated.Value(1))[0];

  const handlePress = () => {
    Animated.sequence([
      Animated.timing(scale, { toValue: 1.3, duration: 120, useNativeDriver: true }),
      Animated.timing(scale, { toValue: 1, duration: 120, useNativeDriver: true }),
    ]).start();
    onPress();
  };

  return (
    <TouchableOpacity 
      style={styles.favoriteButton}
      onPress={handlePress}
      hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
      activeOpacity={0.8}
    >
      <Animated.View style={{ transform: [{ scale }] }}>
        <Ionicons 
          name={isFavorite ? "heart" : "heart-outline"} 
          size={24} 
          color={isFavorite ? "#EF4444" : "#6B7280"} 
        />
      </Animated.View>
    </TouchableOpacity>
  );
}

// MODAL SORTOWANIA
function SortModal({
  visible,
  onClose,
  onSelect,
  currentSort,
  t,
}: {
  visible: boolean;
  onClose: () => void;
  onSelect: (value: SortOption) => void;
  currentSort: SortOption;
  t: (key: string) => string;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.modalOverlay} onPress={onClose}>
        <View style={styles.modalContent}>
          <View style={styles.modalHandle} />
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{t('home.sorting')}</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close-circle" size={28} color="#CBD5E1" />
            </TouchableOpacity>
          </View>
          
          {SORT_OPTIONS.map((option) => {
            const isActive = currentSort === option.value;
            return (
              <TouchableOpacity
                key={option.value}
                style={[styles.sortOption, isActive && styles.sortOptionActive]}
                onPress={() => { onSelect(option.value); onClose(); }}
                activeOpacity={0.7}
              >
                <View style={[styles.sortOptionIcon, isActive && styles.sortOptionIconActive]}>
                  <Ionicons name={option.icon as any} size={22} color={isActive ? '#fff' : Colors.light.accent} />
                </View>
                <Text style={[styles.sortOptionText, isActive && styles.sortOptionTextActive]}>{t(option.labelKey)}</Text>
                {isActive && <Ionicons name="checkmark-circle" size={24} color={Colors.light.accent} />}
              </TouchableOpacity>
            );
          })}
        </View>
      </Pressable>
    </Modal>
  );
}

export default function HomeScreen() {
  const router = useRouter();
  const { user, isLoggedIn } = useAuth();
  const { language, t } = useLocale();
  const { width } = useResponsive();
  const columns = width >= 1280 ? 3 : width >= 768 ? 2 : 1;
  const contentMax = width >= 1440 ? 1280 : width >= 1280 ? 1200 : 1120;
  // ✅ POBIERAMY favoriteIds, aby FlatList wiedział, kiedy ma się odświeżyć
  const { favoriteIds, isFavorite, toggleFavorite } = useFavorites();
  
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [upcomingAppointments, setUpcomingAppointments] = useState<number>(0);
  
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loginPromptVisible, setLoginPromptVisible] = useState(false);
  const [searching, setSearching] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortOption>('name-asc');
  const [preferDistance, setPreferDistance] = useState(true);
  const [showSortModal, setShowSortModal] = useState(false);
  const [selectedCity, setSelectedCity] = useState('');
  const [cityText, setCityText] = useState('');
  const { place, busy: locationBusy, request } = useUserPlace();
  
  const debouncedSearch = useDebounce(searchQuery, 500);
  const latitude = place?.status === 'granted' ? place.latitude : undefined;
  const longitude = place?.status === 'granted' ? place.longitude : undefined;
  const hasOrigin = latitude != null && longitude != null;
  const activeSort: SortOption = hasOrigin && preferDistance && sortBy === 'name-asc' ? 'distance' : sortBy;
  const userCity = place?.city
    || (latitude != null && longitude != null ? nearestCity({ latitude, longitude }, businesses) : '');

  useEffect(() => {
    if (latitude == null || longitude == null || place?.city || !userCity) return;
    void writeUserPlace({ status: 'granted', latitude, longitude, city: userCity });
  }, [latitude, longitude, place?.city, userCity]);

  useEffect(() => {
    const loadSortPreference = async () => {
      try {
        const saved = await AsyncStorage.getItem(SORT_KEY);
        if (saved && saved !== 'name-asc') setSortBy(saved as SortOption);
      } catch (error) {
        console.error('Failed to load sort preference:', error);
      }
    };
    loadSortPreference();
  }, []);

  const saveSortPreference = async (sort: SortOption) => {
    try {
      await AsyncStorage.setItem(SORT_KEY, sort);
    } catch (error) {
      console.error('Failed to save sort preference:', error);
    }
  };

  const handleSortSelect = (sort: SortOption) => {
    setPreferDistance(sort === 'distance');
    setSortBy(sort);
    saveSortPreference(sort);
  };

  useEffect(() => {
    if (!isLoggedIn || !user?.id) return undefined;
    let cancelled = false;
    void (async () => {
      if (user?.role === 'business_owner' || user?.role === 'staff') return;
      if (user.promo_prompt_answered_at) return;
      const seenKey = `@sessly_promo_prompt_${user.id}`;
      const seen = await AsyncStorage.getItem(seenKey);
      if (cancelled || seen) return;
      await AsyncStorage.setItem(seenKey, '1');
      const push = await confirm({
        title: PROMO_PROMPT_TITLE,
        message: `${PROMO_PROMPT_BODY}\n\nWłączyć powiadomienia push?`,
        confirmText: 'Włącz push',
        cancelText: 'Bez push',
      });
      const email = await confirm({
        title: 'E-mail o promocjach',
        message: 'Włączyć osobno e-maile o promocjach i nowościach?',
        confirmText: 'Włącz e-mail',
        cancelText: 'Bez e-maila',
      });
      if (push || email) {
        await updateCurrentUser(customerPromoConsents({ push, email }));
      }
    })();
    return () => { cancelled = true; };
  }, [isLoggedIn, user?.id, user?.role, user?.promo_prompt_answered_at]);

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const data = await getBusinessCategories();
        setCategories(data);
      } catch (error) {
        console.error('Failed to load categories:', error);
      }
    };
    loadCategories();
  }, [language]);

  const loadBusinesses = useCallback(async () => {
    setSearching(true);
    try {
      const data = await searchBusinesses(debouncedSearch, selectedCategory === 'all' ? '' : selectedCategory);
      setBusinesses(data);
      setLoadError(null);
    } catch (error) {
      setLoadError(formatApiError(error, 'Nie udało się wczytać salonów. To błąd wyszukiwania, nie pusty wynik.'));
    } finally {
      setSearching(false);
      setLoading(false);
    }
  }, [debouncedSearch, selectedCategory]);

  useEffect(() => {
    void Promise.resolve().then(loadBusinesses);
  }, [loadBusinesses]);

  const loadUpcomingAppointments = useCallback(async () => {
    if (!isLoggedIn) return;
    try {
      const data = await getUserAppointments();
      const now = new Date();
      const upcoming = data.filter((apt) => {
        if (!apt.start || !apt.status) return false;
        const startDate = new Date(apt.start);
        return startDate > now && apt.status !== 'cancelled';
      });
      setUpcomingAppointments(upcoming.length);
    } catch (error) {
      console.error('Failed to load upcoming appointments:', error);
    }
  }, [isLoggedIn]);

  useFocusEffect(
    useCallback(() => {
      loadUpcomingAppointments();
    }, [loadUpcomingAppointments])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([loadBusinesses(), loadUpcomingAppointments()]);
    setRefreshing(false);
  };

  const handleFavoritePress = async (business: Business) => {
    if (!isLoggedIn) {
      setLoginPromptVisible(true);
      return;
    }
    try {
      await toggleFavorite(business);
    } catch {
      notify(t('common.errorTitle'), t('home.favoriteError'));
    }
  };

  const sortedBusinesses = useMemo(() => {
    if (!Array.isArray(businesses)) return [];
    const sorted = [...businesses];
    switch (activeSort) {
      case 'name-asc': sorted.sort((a, b) => a.name.localeCompare(b.name)); break;
      case 'name-desc': sorted.sort((a, b) => b.name.localeCompare(a.name)); break;
      case 'newest':
        sorted.sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));
        break;
      case 'rating':
        sorted.sort((a, b) => (Number(b.rating_avg) || -1) - (Number(a.rating_avg) || -1) || a.name.localeCompare(b.name, 'pl'));
        break;
      case 'distance':
        if (latitude == null || longitude == null) break;
        sorted.sort((a, b) => {
          const origin = { latitude, longitude };
          const left = a.latitude != null && a.longitude != null
            ? distanceKm(origin, { latitude: Number(a.latitude), longitude: Number(a.longitude) })
            : Number.POSITIVE_INFINITY;
          const right = b.latitude != null && b.longitude != null
            ? distanceKm(origin, { latitude: Number(b.latitude), longitude: Number(b.longitude) })
            : Number.POSITIVE_INFINITY;
          return left - right || a.name.localeCompare(b.name, 'pl');
        });
        break;
    }
    if (selectedCity) {
      const town = selectedCity.toLocaleLowerCase('pl');
      return sorted.filter((item) => `${item.city || ''}`.toLocaleLowerCase('pl').includes(town));
    }
    return sorted;
  }, [businesses, activeSort, latitude, longitude, selectedCity]);

  const formatBusinessAddress = (business: Business): string => {
    if (business.address) return business.address;
    const parts = [business.address_line1, business.city].filter(Boolean);
    return parts.join(', ');
  };

  // Element (nie funkcja) — FlatList nie remountuje inputu przy każdym znaku.
  const listHeader = (
    <HomeListHeader
      isLoggedIn={isLoggedIn}
      firstName={user?.first_name}
      username={user?.username}
      avatarUrl={user?.avatar_url}
      searchQuery={searchQuery}
      onChangeSearch={setSearchQuery}
      upcomingAppointments={upcomingAppointments}
      categories={visibleCategories(categories)}
      selectedCategory={selectedCategory}
      onSelectCategory={setSelectedCategory}
      loading={loading}
      resultsCount={sortedBusinesses.length}
      onOpenSort={() => setShowSortModal(true)}
      onOpenRanking={() => router.push('/ranking' as never)}
      language={language}
      t={t}
      onLogin={() => router.push('/(auth)/login')}
      onAccount={() => router.push('/(tabs)/account')}
      onAppointments={() => router.push('/(tabs)/appointments')}
      locationBusy={locationBusy}
      locationLabel={
        locationBusy
          ? t('home.locationBusy')
          : place?.status === 'denied'
            ? t('home.locationDenied')
            : userCity
              ? t('home.nearCity', undefined, { city: userCity })
              : t('home.useLocation')
      }
      onUseLocation={() => { void request(); }}
      cityText={cityText}
      onChangeCityText={(text) => {
        setCityText(text);
        if (!text.trim()) setSelectedCity('');
      }}
      onSearchCity={(name) => {
        setCityText(name);
        setSelectedCity(name.trim());
      }}
      cityNames={businesses.map((item) => item.city || '')}
    />
  );

  const renderBusinessCard = ({ item }: { item: Business }) => {
    // ✅ POPRAWKA: Zawsze sprawdzamy tylko numeryczne ID (zgodnie z FavoritesContext)
    const favorite = isFavorite(String(item.id));
    
    const imageUrl = item.cover_image || item.logo_url;
    const address = formatBusinessAddress(item);
    const km = latitude != null && longitude != null && item.latitude != null && item.longitude != null
      ? distanceKm({ latitude, longitude }, { latitude: Number(item.latitude), longitude: Number(item.longitude) })
      : null;
    const placeLine = km == null ? address : address ? `${formatKm(km)} · ${address}` : formatKm(km);

    const categoryDisplay = item.category_label
      || categoryLabel(item.category, language, t('category.fallback'));

    return (
      <TouchableOpacity 
        style={[styles.card, columns > 1 && styles.cardGrid]}
        onPress={() => router.push({ pathname: '/business/[id]', params: { id: item.slug || String(item.id) } })}
        activeOpacity={0.9}
      >
        <View style={[styles.imageContainer, columns > 1 && styles.imageContainerGrid]}>
          {imageUrl ? (
            <Image source={{ uri: imageUrl }} style={styles.businessImage} contentFit="cover" contentPosition="center" transition={200} />
          ) : (
            <View style={styles.businessImagePlaceholder}>
              <Ionicons name="storefront-outline" size={42} color="#A78BFA" />
            </View>
          )}
          <View style={styles.favoriteContainer}>
            <AnimatedHeart isFavorite={favorite} onPress={() => handleFavoritePress(item)} />
          </View>
        </View>
        
        <View style={styles.cardContent}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.businessName} numberOfLines={2}>{item.name}</Text>
          </View>

          <Text style={styles.categoryLabel}>{categoryDisplay}</Text>

          {placeLine ? (
            <View style={styles.addressRow}>
              <Ionicons name="location-outline" size={16} color={Colors.light.textSecondary} />
              <Text style={styles.addressText} numberOfLines={1}>{placeLine}</Text>
            </View>
          ) : null}
          
          <View style={styles.cardFooter}>
            <View style={styles.servicesCountBadge}>
              <Text style={styles.servicesCountText}>
                {t('home.servicesCount', undefined, {
                  count: item.services_count || 0,
                  label: serviceWord(item.services_count || 0, language),
                })}
              </Text>
            </View>
            <View style={styles.bookBtn}>
              <Text style={styles.bookBtnText}>
                {!user || user.role === 'customer' ? t('home.book') : t('home.details')}
              </Text>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  if (user?.role === 'business_owner') {
    return <LazyRoleHome role="business_owner" />;
  }
  if (user?.role === 'staff') {
    return <LazyRoleHome role="staff" />;
  }

  return (
    <View style={[styles.container, columns > 1 && styles.containerDesktop, columns > 1 && { maxWidth: contentMax }]}>
      <Seo
        title="Salony"
        description="Przeglądaj salony i umawiaj wizyty w Sessly."
        path="/"
      />
      {loading && !refreshing ? (
        <View>
          {listHeader}
          <View style={[styles.listContent, columns > 1 && styles.listContentDesktop]}>
            <SkeletonCard />
            <SkeletonCard />
          </View>
        </View>
      ) : (
        <FlatList
          data={sortedBusinesses}
          extraData={favoriteIds}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderBusinessCard}
          ListHeaderComponent={listHeader}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.list, columns > 1 && styles.listDesktop]}
          numColumns={columns}
          key={`home-${columns}`}
          columnWrapperStyle={columns > 1 ? styles.columnWrapper : undefined}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.light.accent} />}
          ListEmptyComponent={
            searching ? (
              <ActivityIndicator size="large" color={Colors.light.accent} style={{ marginTop: 40 }} />
            ) : loadError ? (
              <View style={styles.emptyContainer}>
                <Ionicons name="cloud-offline-outline" size={42} color="#DC2626" />
                <Text style={styles.emptyTitle}>{t('common.errorTitle', 'Błąd')}</Text>
                <Text style={styles.emptyText}>{loadError}</Text>
                <TouchableOpacity style={styles.bookBtn} onPress={() => { void loadBusinesses(); }}>
                  <Text style={styles.bookBtnText}>{t('common.retry')}</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.emptyContainer}>
                <Image
                  source={require('../../assets/images/icon.png')}
                  style={styles.emptyLogo}
                  contentFit="contain"
                />
                <Text style={styles.emptyTitle}>{t('home.emptyTitle', 'Brak wyników')}</Text>
                <Text style={styles.emptyText}>{t('home.emptyText', 'Nie znaleźliśmy salonów pasujących do Twoich kryteriów.')}</Text>
              </View>
            )
          }
          showsVerticalScrollIndicator={false}
        />
      )}

      <SortModal 
        visible={showSortModal} 
        onClose={() => setShowSortModal(false)} 
        onSelect={handleSortSelect} 
        currentSort={activeSort}
        t={t}
      />
      <LoginRequiredModal
        visible={loginPromptVisible}
        title={t('home.loginRequired')}
        message={t('home.loginToFavorite')}
        cancelLabel={t('common.cancel')}
        confirmLabel={t('account.login')}
        onCancel={() => setLoginPromptVisible(false)}
        onConfirm={() => {
          setLoginPromptVisible(false);
          router.push('/(auth)/login');
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  containerDesktop: {
    maxWidth: 1120,
    width: '100%',
    alignSelf: 'center',
  },
  
  headerWrapper: { backgroundColor: '#F8FAFC' },
  headerGradient: { paddingTop: Platform.OS === 'ios' ? 60 : 40, paddingBottom: 30, paddingHorizontal: 20, overflow: 'hidden' },
  headerCircle1: { position: 'absolute', top: -40, right: -40, width: 160, height: 160, borderRadius: 80, backgroundColor: 'rgba(255,255,255,0.1)' },
  headerCircle2: { position: 'absolute', bottom: -20, left: -20, width: 100, height: 100, borderRadius: 50, backgroundColor: 'rgba(255,255,255,0.1)' },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, zIndex: 10 },
  logoContainer: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logoMark: { width: 28, height: 28, borderRadius: 8 },
  appName: { fontSize: 22, fontWeight: '900', color: '#fff', letterSpacing: 0.5 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  
  userBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.2)', paddingVertical: 6, paddingLeft: 14, paddingRight: 6, borderRadius: 24, gap: 8 },
  avatarPlaceholder: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center' },
  avatarImage: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#fff' },
  avatarText: { fontSize: 14, fontWeight: '800', color: '#8B5CF6' },
  userName: { fontSize: 14, fontWeight: '700', color: '#fff', maxWidth: 100 },
  
  loginPill: { backgroundColor: '#fff', paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20 },
  loginPillText: { fontSize: 14, fontWeight: '800', color: '#8B5CF6' },
  
  greeting: { fontSize: 26, fontWeight: '800', color: '#fff' },
  subtitle: { fontSize: 15, color: 'rgba(255,255,255,0.8)', marginTop: 4, marginBottom: 20 },
  
  searchContainer: { 
    zIndex: 10,
    backgroundColor: 'transparent',
    borderRadius: 16,
    overflow: 'hidden'
  },
  
  locatePill: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', backgroundColor: '#fff', paddingVertical: 8, paddingHorizontal: 14, borderRadius: 20, marginTop: 12, gap: 6 },
  locatePillText: { color: '#6d28d9', fontSize: 14, fontWeight: '800' },
  upcomingPill: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.2)', alignSelf: 'flex-start', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 12, marginTop: 12, gap: 6 },
  upcomingText: { color: '#fff', fontSize: 13, fontWeight: '600' },

  categoriesWrapper: { backgroundColor: '#F8FAFC', paddingVertical: 14, position: 'relative', zIndex: 1 },
  cityFieldWrap: {
    marginHorizontal: 20,
    marginTop: -8,
    marginBottom: 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    zIndex: 30,
    overflow: 'visible',
  },
  cityFieldLabel: { fontSize: 12, fontWeight: '800', color: '#64748B', marginBottom: 2 },
  categoryFade: { position: 'absolute', right: 0, top: 0, bottom: 0, width: 36 },
  categoriesScroll: { paddingLeft: 20, paddingRight: 36, gap: 10 },
  categoryChip: { minHeight: 44, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 24, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0', justifyContent: 'center' },
  categoryChipActive: { backgroundColor: '#8B5CF6', borderColor: '#8B5CF6' },
  categoryText: { fontSize: 14, fontWeight: '600', color: '#64748B' },
  categoryTextActive: { color: '#fff' },

  resultsHeader: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginBottom: 10, gap: 8 },
  storageNote: { flexBasis: '100%', color: '#64748B', fontSize: 12, lineHeight: 17 },
  resultsCount: { fontSize: 15, fontWeight: '700', color: '#334155' },
  sortButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#EDE9FE', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, gap: 6 },
  sortButtonText: { fontSize: 14, color: '#8B5CF6', fontWeight: '700' },

  list: { paddingBottom: 100 },
  listDesktop: { paddingHorizontal: 12, paddingBottom: 120 },
  listContent: { padding: 20 },
  listContentDesktop: { paddingHorizontal: 12 },
  columnWrapper: { paddingHorizontal: 8 },
  
  card: { backgroundColor: '#fff', marginHorizontal: 20, marginBottom: 20, borderRadius: 16, overflow: 'hidden', shadowColor: '#4C1D95', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.06, shadowRadius: 10, elevation: 4 },
  cardGrid: { flex: 1, marginHorizontal: 8, marginBottom: 16, maxWidth: undefined },
  imageContainer: { width: '100%', aspectRatio: 16 / 9, backgroundColor: '#F1F5F9', position: 'relative' },
  imageContainerGrid: { height: 150 },
  businessImage: { width: '100%', height: '100%' },
  businessImagePlaceholder: { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center', backgroundColor: '#F5F3FF' },
  
  favoriteButton: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff', borderRadius: 22, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 3 },
  favoriteContainer: { position: 'absolute', top: 12, right: 12 },
  
  cardContent: { padding: 16 },
  cardHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 },
  businessName: { fontSize: 18, fontWeight: '800', color: '#1E293B', flex: 1, minWidth: 0 },
  categoryLabel: { fontSize: 13, color: '#8B5CF6', fontWeight: '600', marginBottom: 8 },
  addressRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 14 },
  addressText: { fontSize: 14, color: '#64748B', flex: 1 },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#F1F5F9', paddingTop: 14 },
  servicesCountBadge: { backgroundColor: '#F8FAFC', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  servicesCountText: { fontSize: 12, color: '#64748B', fontWeight: '600' },
  bookBtn: { backgroundColor: '#8B5CF6', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 12 },
  bookBtnText: { color: '#fff', fontSize: 13, fontWeight: '700' },

  emptyContainer: { alignItems: 'center', marginTop: 60, paddingHorizontal: 40 },
  emptyLogo: { width: 72, height: 72, borderRadius: 18, opacity: 0.85, marginBottom: 4 },
  emptyTitle: { fontSize: 20, fontWeight: '800', color: '#1E293B', marginTop: 16, marginBottom: 8 },
  emptyText: { fontSize: 15, color: '#64748B', textAlign: 'center' },
  
  skeletonCard: { backgroundColor: '#fff', borderRadius: 16, marginBottom: 20, overflow: 'hidden', borderWidth: 1, borderColor: '#F1F5F9' },
  skeletonImage: { width: '100%', height: 160, backgroundColor: '#E2E8F0' },
  skeletonContent: { padding: 16 },
  skeletonTitle: { width: '60%', height: 20, backgroundColor: '#E2E8F0', borderRadius: 6, marginBottom: 12 },
  skeletonSubtitle: { width: '40%', height: 14, backgroundColor: '#E2E8F0', borderRadius: 6, marginBottom: 16 },
  skeletonRow: { flexDirection: 'row', justifyContent: 'space-between' },
  skeletonBadge: { width: 80, height: 30, backgroundColor: '#E2E8F0', borderRadius: 8 },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.6)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 40 },
  modalHandle: { width: 40, height: 5, backgroundColor: '#E2E8F0', borderRadius: 3, alignSelf: 'center', marginBottom: 20 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 20, fontWeight: '800', color: '#1E293B' },
  closeButton: { padding: 4 },
  sortOption: { flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 16, backgroundColor: '#F8FAFC', marginBottom: 8, gap: 12 },
  sortOptionActive: { backgroundColor: '#F5F3FF', borderWidth: 2, borderColor: '#8B5CF6' },
  sortOptionIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center' },
  sortOptionIconActive: { backgroundColor: '#8B5CF6' },
  sortOptionText: { fontSize: 16, flex: 1, color: '#334155', fontWeight: '600' },
  sortOptionTextActive: { color: '#8B5CF6', fontWeight: '800' }
});