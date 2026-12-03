import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { getBusinessCategories, searchBusinesses } from '../../api/business';
import { Seo } from '../../components/Seo';
import { SalonCard, salonCardFromBusiness } from '../../components/web/SalonCard';
import { WebPage } from '../../components/web/WebShell';
import { categoryLabel } from '../../utils/categories';
import { pluralCount, PLACE_FORMS } from '../../utils/plural';
import type { Business } from '../../types/api';

export default function WebCategory() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [name, setName] = useState('');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    void (async () => {
      try {
        const [items, categories] = await Promise.all([
          searchBusinesses('', slug || ''),
          getBusinessCategories(),
        ]);
        if (!alive) return;
        setBusinesses(items);
        const match = categories.find((item) => item.value === slug || item.slug === slug);
        setName(match?.label || match?.name || categoryLabel(slug, 'pl'));
        setError(null);
      } catch {
        if (alive) setError('Nie udało się wczytać salonów w tej kategorii.');
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [slug]);

  const visible = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('pl');
    if (!q) return businesses;
    return businesses.filter((item) => `${item.name} ${item.city || ''}`.toLocaleLowerCase('pl').includes(q));
  }, [businesses, query]);

  const title = name || 'Kategoria';

  return (
    <WebPage title={title} lede="Salony z tej kategorii. Wybierz wizytówkę i umów termin.">
      <Seo title={title} description={`Salony w kategorii ${title} na Sessly.`} path={slug ? `/category/${slug}` : undefined} />
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Szukaj w kategorii"
        placeholderTextColor="#3f3a4c"
        accessibilityLabel="Szukaj w kategorii"
        style={{
          marginTop: 16,
          backgroundColor: '#fff',
          borderWidth: 1,
          borderColor: '#e6e1f0',
          borderRadius: 14,
          minHeight: 48,
          paddingHorizontal: 14,
          fontWeight: '700',
        }}
      />
      {loading ? <ActivityIndicator color="#6d28d9" style={{ marginTop: 24 }} /> : null}
      {error ? <Text style={{ color: '#9f1239', fontWeight: '700', marginTop: 12 }}>{error}</Text> : null}
      {!loading ? <Text style={{ marginTop: 12, color: '#3f3a4c', fontWeight: '700' }}>{pluralCount(visible.length, PLACE_FORMS)}</Text> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 14 }}>
        {visible.map((item) => (
          <View key={item.id} style={{ flexGrow: 1, flexBasis: 280 }}>
            <SalonCard salon={salonCardFromBusiness(item)} />
          </View>
        ))}
      </View>
      {!loading && visible.length === 0 ? (
        <Pressable>
          <Text style={{ marginTop: 8, color: '#3f3a4c', fontWeight: '600' }}>Brak salonów dla tego filtra.</Text>
        </Pressable>
      ) : null}
    </WebPage>
  );
}
