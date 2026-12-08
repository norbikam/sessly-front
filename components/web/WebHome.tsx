import { useEffect, useMemo, useState } from 'react';
import { Link } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { API_BASE_URL } from '../../api/client';
import { getBusinessCategories, searchBusinesses, type BusinessCategory } from '../../api/business';
import { getUserAppointments } from '../../api/appointments';
import CityField from '../search/CityField';
import { useAuth } from '../../contexts/AuthContext';
import { Seo } from '../Seo';
import { visibleCategories } from '../../utils/categories';
import { firmWord } from '../../utils/plural';
import { categoryName, copy } from '../../web-landing/locale';
import { useLocale } from '../../contexts/LocaleContext';
import { recordCityPick } from '../../utils/popularCities';
import { SalonCard, salonCardFromBusiness } from './SalonCard';
import { WebPage } from './WebShell';
import { useUserPlace } from '../../hooks/useUserPlace';
import { distanceKm, formatKm, nearestCity } from '../../utils/geo';
import { writeUserPlace } from '../../utils/userPlace';
import type { Business } from '../../types/api';

const FALLBACK: BusinessCategory[] = [
  { value: 'hairdresser', label: 'Fryzjer', slug: 'hairdresser', name: 'Fryzjer', count: 0 },
  { value: 'doctor', label: 'Lekarz', slug: 'doctor', name: 'Lekarz', count: 0 },
  { value: 'beauty', label: 'Uroda i kosmetyka', slug: 'beauty', name: 'Uroda i kosmetyka', count: 0 },
  { value: 'spa', label: 'SPA i masaż', slug: 'spa', name: 'SPA i masaż', count: 0 },
  { value: 'aesthetic', label: 'Medycyna estetyczna', slug: 'aesthetic', name: 'Medycyna estetyczna', count: 0 },
  { value: 'massage', label: 'Masaż', slug: 'massage', name: 'Masaż', count: 0 },
  { value: 'fitness', label: 'Fitness', slug: 'fitness', name: 'Fitness', count: 0 },
  { value: 'other', label: 'Inne', slug: 'other', name: 'Inne', count: 0 },
];

export function WebHome() {
  const { user, isLoggedIn, isLoading } = useAuth();
  const { language } = useLocale();
  const text = (key: string, vars?: Record<string, string | number>) => copy(language, key, vars);
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('');
  const [category, setCategory] = useState('');
  const [applied, setApplied] = useState({ query: '', city: '', category: '' });
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [categories, setCategories] = useState<BusinessCategory[]>(FALLBACK);
  const [loading, setLoading] = useState(true);
  const [upcoming, setUpcoming] = useState(0);
  const { place, busy, request } = useUserPlace();

  useEffect(() => {
    let alive = true;
    void (async () => {
      try {
        const [items, cats] = await Promise.all([
          searchBusinesses(''),
          getBusinessCategories().catch(() => FALLBACK),
        ]);
        if (!alive) return;
        setBusinesses(items);
        if (cats.length) setCategories(cats);
      } catch {
        if (alive) setBusinesses([]);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!isLoggedIn) return undefined;
    let alive = true;
    void getUserAppointments().then((rows) => {
      if (!alive) return;
      const now = Date.now();
      setUpcoming(rows.filter((item) => item.status !== 'cancelled' && item.status !== 'completed' && new Date(item.start).getTime() > now).length);
    }).catch(() => {
      if (alive) setUpcoming(0);
    });
    return () => { alive = false; };
  }, [isLoggedIn]);

  const latitude = place?.status === 'granted' ? place.latitude : undefined;
  const longitude = place?.status === 'granted' ? place.longitude : undefined;
  const userCity = place?.city
    || (latitude != null && longitude != null ? nearestCity({ latitude, longitude }, businesses) : '');

  useEffect(() => {
    if (latitude == null || longitude == null || place?.city || !userCity) return;
    void writeUserPlace({ status: 'granted', latitude, longitude, city: userCity });
  }, [latitude, longitude, place?.city, userCity]);

  const cityNames = useMemo(() => businesses.map((item) => item.city || ''), [businesses]);

  const visible = useMemo(() => {
    const q = applied.query.trim().toLocaleLowerCase('pl');
    const town = applied.city.trim().toLocaleLowerCase('pl');
    const rows = businesses.filter((item) => {
      if (applied.category && item.category !== applied.category) return false;
      if (town && !`${item.city || ''}`.toLocaleLowerCase('pl').includes(town)) return false;
      if (!q) return true;
      const hay = `${item.name} ${item.category_label || ''} ${item.localized_description || item.description || ''}`.toLocaleLowerCase('pl');
      return hay.includes(q);
    });
    if (latitude == null || longitude == null) return rows.map((item) => ({ item, distance: null as string | null }));
    const origin = { latitude, longitude };
    return rows
      .map((item) => {
        const km = item.latitude != null && item.longitude != null
          ? distanceKm(origin, { latitude: Number(item.latitude), longitude: Number(item.longitude) })
          : null;
        return { item, distance: km == null ? null : formatKm(km), km };
      })
      .sort((a, b) => (a.km ?? Number.POSITIVE_INFINITY) - (b.km ?? Number.POSITIVE_INFINITY));
  }, [applied, businesses, latitude, longitude]);

  const firstName = user?.first_name;
  const title = !isLoading && isLoggedIn && firstName
    ? text('landing.helloName', { name: firstName })
    : text('landing.hello');
  const visits = upcoming === 1
    ? text('landing.visitsOne')
    : upcoming > 0
      ? text('landing.visitsMany', { count: upcoming })
      : text('landing.visitsNone');

  return (
    <WebPage
      title={title}
      lede={isLoggedIn ? text('landing.homeIn') : text('landing.homeOut')}
    >
      <Seo
        title={title}
        description="Szukaj salonów beauty i wellness i rezerwuj wizyty online w Sessly."
        path="/home"
      />
      {isLoggedIn ? (
        <View style={styles.personal}>
          <Link href="/appointments" style={styles.personalLink}>
            {visits}
          </Link>
          <Link href="/favorites" style={styles.personalLink}>{text('landing.favoriteSalons')}</Link>
        </View>
      ) : null}
      <View style={styles.search}>
        <View style={styles.field}>
          <Text style={styles.fieldLabel}>{text('landing.serviceLabel')}</Text>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={text('landing.servicePlaceholder')}
            placeholderTextColor="#3f3a4c"
            style={styles.input}
            accessibilityLabel={text('landing.serviceLabel')}
          />
        </View>
        <View style={[styles.field, styles.cityField]}>
          <Text style={styles.fieldLabel}>{text('landing.cityLabel')}</Text>
          <CityField
            value={city}
            onChangeText={setCity}
            onSearch={(name) => {
              setCity(name);
              setApplied({ query, city: name, category });
            }}
            cities={cityNames}
          />
        </View>
        <Pressable
          style={styles.go}
          onPress={() => {
            setApplied({ query, city, category });
            recordCityPick(API_BASE_URL, city);
          }}
          accessibilityRole="button"
        >
          <Text style={styles.goText}>{text('landing.search')}</Text>
        </Pressable>
      </View>
      <Pressable
        style={styles.locate}
        onPress={() => { void request(); }}
        disabled={busy}
        accessibilityRole="button"
      >
        <Text style={styles.locateText}>
          {busy ? text('landing.locationBusy') : place?.status === 'denied' ? text('landing.locationDenied') : userCity ? text('landing.nearCity', { city: userCity }) : text('landing.useLocation')}
        </Text>
      </Pressable>
      <Text style={styles.h2}>{text('landing.categories')}</Text>
      <View style={styles.cats}>
        <Pressable onPress={() => { setCategory(''); setApplied((prev) => ({ ...prev, category: '' })); }} style={[styles.cat, !category && styles.catOn]}>
          <Text style={[styles.catText, !category && styles.catTextOn]}>{text('landing.all')}</Text>
        </Pressable>
        {visibleCategories(categories).map((item) => {
          const value = item.value || item.slug;
          const on = category === value;
          return (
            <Pressable
              key={value}
              onPress={() => {
                setCategory(value);
                setApplied((prev) => ({ ...prev, category: value }));
              }}
              style={[styles.cat, on && styles.catOn]}
            >
              <Text style={[styles.catText, on && styles.catTextOn]}>{categoryName(language, value, item.label || item.name || '')}</Text>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.resultsHead}>
        <Text style={styles.h2}>{applied.query || applied.city || applied.category ? text('landing.salons') : text('landing.featured')}</Text>
        <Link href="/map" style={styles.mapLink}>{text('landing.showMap')}</Link>
      </View>
      <Text style={styles.count}>{loading ? text('landing.searching') : `${visible.length} ${firmWord(visible.length, language)}`}</Text>
      {loading ? <ActivityIndicator color="#6d28d9" style={{ marginTop: 24 }} /> : (
        <View style={visible.length > 0 && visible.length <= 2 ? styles.featureList : styles.grid}>
          {visible.length === 0 ? (
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>{text('landing.emptyTitle')}</Text>
              <Text style={styles.emptyBody}>{text('landing.emptyBody')}</Text>
            </View>
          ) : visible.map(({ item, distance }) => (
            <SalonCard
              key={item.id || item.slug}
              salon={{
                ...salonCardFromBusiness(item),
                category: categoryName(language, item.category, item.category_label || ''),
              }}
              featured={visible.length <= 2}
              distance={distance}
            />
          ))}
        </View>
      )}
    </WebPage>
  );
}

const styles = StyleSheet.create({
  personal: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 16 },
  personalLink: {
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e6e1f0',
    color: '#4c1d95',
    fontWeight: '800',
    lineHeight: 40,
  },
  search: {
    marginTop: 18,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e6e1f0',
    borderRadius: 18,
    overflow: 'visible',
    zIndex: 5,
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  field: { flexGrow: 1, flexBasis: 220, paddingHorizontal: 14, paddingVertical: 12, gap: 2, minWidth: 0 },
  cityField: { position: 'relative', zIndex: 6, overflow: 'visible' },
  fieldLabel: { fontSize: 12, fontWeight: '800', color: '#3f3a4c' },
  input: { fontSize: 16, fontWeight: '700', color: '#16141f', minHeight: 32, outlineStyle: 'none' } as object,
  go: {
    margin: 8,
    minHeight: 48,
    minWidth: 120,
    borderRadius: 12,
    backgroundColor: '#6d28d9',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  goText: { color: '#fff', fontWeight: '800' },
  locate: {
    alignSelf: 'flex-start',
    marginTop: 10,
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#ddd6fe',
    backgroundColor: '#f3eefe',
  },
  locateText: { color: '#4c1d95', fontWeight: '800', lineHeight: 40 },
  h2: { marginTop: 28, fontSize: 22, fontWeight: '800', color: '#16141f' },
  cats: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  cat: {
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e6e1f0',
    justifyContent: 'center',
  },
  catOn: { backgroundColor: '#6d28d9', borderColor: '#6d28d9' },
  catText: { fontWeight: '800', color: '#16141f' },
  catTextOn: { color: '#fff' },
  resultsHead: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 },
  mapLink: { color: '#6d28d9', fontWeight: '800', marginBottom: 2 },
  count: { color: '#3f3a4c', fontWeight: '700', marginTop: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 14 },
  featureList: { gap: 14, marginTop: 14, width: '100%' },
  empty: { padding: 20, borderRadius: 18, borderWidth: 1, borderStyle: 'dashed', borderColor: '#d4ccea', backgroundColor: '#fff', flex: 1 },
  emptyTitle: { fontWeight: '800', fontSize: 18, color: '#16141f' },
  emptyBody: { marginTop: 6, color: '#3f3a4c', fontWeight: '600' },
});
