import { useEffect, useMemo, useState } from 'react';
import { Link } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { getBusinessCategories, searchBusinesses, type BusinessCategory } from '../../api/business';
import { getUserAppointments } from '../../api/appointments';
import { useAuth } from '../../contexts/AuthContext';
import { Seo } from '../Seo';
import { categoryLabel, visibleCategories } from '../../utils/categories';
import { pluralCount, FIRM_FORMS } from '../../utils/plural';
import { SalonCard, salonCardFromBusiness } from './SalonCard';
import { WebPage } from './WebShell';
import { useUserPlace } from '../../hooks/useUserPlace';
import { citiesWithUserFirst, distanceKm, formatKm, nearestCity } from '../../utils/geo';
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

  const cities = useMemo(
    () => citiesWithUserFirst(businesses.map((item) => item.city || ''), userCity),
    [businesses, userCity],
  );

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
  const title = !isLoading && isLoggedIn && firstName ? `Cześć, ${firstName}` : 'Umów wizytę';

  return (
    <WebPage
      title={title}
      lede={isLoggedIn
        ? 'Twoje salony, terminy i wyszukiwanie w jednym miejscu.'
        : 'Wybierz usługę i miasto. Porównaj salony beauty i wellness i zarezerwuj termin online.'}
    >
      <Seo
        title={title}
        description="Szukaj salonów beauty i wellness i rezerwuj wizyty online w Sessly."
        path="/home"
      />
      {isLoggedIn ? (
        <View style={styles.personal}>
          <Link href="/appointments" style={styles.personalLink}>
            {upcoming === 1 ? '1 nadchodząca wizyta' : upcoming > 0 ? `${upcoming} nadchodzące wizyty` : 'Twoje wizyty'}
          </Link>
          <Link href="/favorites" style={styles.personalLink}>Ulubione salony</Link>
        </View>
      ) : null}
      <View style={styles.search}>
        <View style={styles.field}>
          <Text style={styles.fieldLabel}>Usługa lub salon</Text>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="np. depilacja, laser, fryzjer"
            placeholderTextColor="#3f3a4c"
            style={styles.input}
            accessibilityLabel="Usługa lub salon"
          />
        </View>
        <View style={styles.field}>
          <Text style={styles.fieldLabel}>Miasto</Text>
          <TextInput
            value={city}
            onChangeText={setCity}
            placeholder="np. Słupsk"
            placeholderTextColor="#3f3a4c"
            style={styles.input}
            accessibilityLabel="Miasto"
          />
        </View>
        <Pressable
          style={styles.go}
          onPress={() => setApplied({ query, city, category })}
          accessibilityRole="button"
        >
          <Text style={styles.goText}>Szukaj</Text>
        </Pressable>
      </View>
      <Pressable
        style={styles.locate}
        onPress={() => { void request(); }}
        disabled={busy}
        accessibilityRole="button"
      >
        <Text style={styles.locateText}>
          {busy ? 'Szukam lokalizacji…' : place?.status === 'denied' ? 'Lokalizacja wyłączona — spróbuj ponownie' : userCity ? `W pobliżu: ${userCity}` : 'Użyj mojej lokalizacji'}
        </Text>
      </Pressable>
      {cities.length ? (
        <View style={styles.cities} accessibilityLabel="Miasta">
          {cities.slice(0, 8).map((name) => (
            <Pressable
              key={name}
              style={[styles.cityChip, city === name && styles.cityChipOn]}
              onPress={() => {
                setCity(name);
                setApplied((prev) => ({ ...prev, city: name }));
              }}
            >
              <Text style={[styles.cityChipText, city === name && styles.catTextOn]}>{name}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      <Text style={styles.h2}>Kategorie</Text>
      <View style={styles.cats}>
        <Pressable onPress={() => { setCategory(''); setApplied((prev) => ({ ...prev, category: '' })); }} style={[styles.cat, !category && styles.catOn]}>
          <Text style={[styles.catText, !category && styles.catTextOn]}>Wszystkie</Text>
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
              <Text style={[styles.catText, on && styles.catTextOn]}>{item.label || item.name || categoryLabel(value, 'pl')}</Text>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.resultsHead}>
        <Text style={styles.h2}>{applied.query || applied.city || applied.category ? 'Salony' : 'Polecane'}</Text>
        <Link href="/map" style={styles.mapLink}>Pokaż na mapie</Link>
      </View>
      <Text style={styles.count}>{loading ? 'Szukamy salonów…' : pluralCount(visible.length, FIRM_FORMS)}</Text>
      {loading ? <ActivityIndicator color="#6d28d9" style={{ marginTop: 24 }} /> : (
        <View style={visible.length > 0 && visible.length <= 2 ? styles.featureList : styles.grid}>
          {visible.length === 0 ? (
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>Brak wyników</Text>
              <Text style={styles.emptyBody}>Zmień frazę, miasto albo kategorię.</Text>
            </View>
          ) : visible.map(({ item, distance }) => (
            <SalonCard
              key={item.id || item.slug}
              salon={salonCardFromBusiness(item)}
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
    overflow: 'hidden',
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  field: { flexGrow: 1, flexBasis: 220, paddingHorizontal: 14, paddingVertical: 12, gap: 2 },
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
  cities: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  cityChip: {
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#e6e1f0',
    backgroundColor: '#fff',
  },
  cityChipOn: { backgroundColor: '#6d28d9', borderColor: '#6d28d9' },
  cityChipText: { color: '#16141f', fontWeight: '800', lineHeight: 36 },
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
