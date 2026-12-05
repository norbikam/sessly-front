import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { getBusinesses } from '../../api/business';
import { OsmMapView } from '../../components/OsmMapView';
import { Seo } from '../../components/Seo';
import { SalonCard, salonCardFromBusiness } from '../../components/web/SalonCard';
import { WebPage } from '../../components/web/WebShell';
import { ClientOnly } from '../../components/web/ClientOnly';
import { useUserPlace } from '../../hooks/useUserPlace';
import { distanceKm, formatKm } from '../../utils/geo';
import type { Business } from '../../types/api';

function readRememberedPlace(): { latitude: number; longitude: number } | null {
  if (typeof window === 'undefined') return null;
  try {
    const value = JSON.parse(window.localStorage.getItem('sessly_user_place') || 'null') as {
      status?: string;
      latitude?: number;
      longitude?: number;
    } | null;
    const latitude = Number(value?.latitude);
    const longitude = Number(value?.longitude);
    if (value?.status === 'granted' && Number.isFinite(latitude) && Number.isFinite(longitude)) {
      return { latitude, longitude };
    }
  } catch {
    /* Ignore a broken saved place. */
  }
  return null;
}

export default function WebMap() {
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { place, busy, request } = useUserPlace();
  const latitude = place?.status === 'granted' ? place.latitude : undefined;
  const longitude = place?.status === 'granted' ? place.longitude : undefined;

  useEffect(() => {
    let alive = true;
    void getBusinesses().then((rows) => {
      if (!alive) return;
      setBusinesses(rows);
    }).catch(() => {
      if (alive) setError('Nie udało się wczytać mapy salonów.');
    }).finally(() => {
      if (alive) setLoading(false);
    });
    return () => { alive = false; };
  }, []);

  const markers = useMemo(() => businesses.flatMap((item) => {
    if (item.latitude == null || item.longitude == null) return [];
    return [{
      id: String(item.id),
      latitude: Number(item.latitude),
      longitude: Number(item.longitude),
      title: item.name,
      selected: selected === String(item.id),
    }];
  }), [businesses, selected]);

  const ranked = useMemo(() => {
    const origin = latitude != null && longitude != null ? { latitude, longitude } : null;
    return businesses
      .map((item) => {
        const km = origin && item.latitude != null && item.longitude != null
          ? distanceKm(origin, { latitude: Number(item.latitude), longitude: Number(item.longitude) })
          : null;
        return { item, km };
      })
      .sort((a, b) => (a.km ?? Number.POSITIVE_INFINITY) - (b.km ?? Number.POSITIVE_INFINITY));
  }, [businesses, latitude, longitude]);

  const remembered = useMemo(() => readRememberedPlace(), []);
  const origin = useMemo(
    () => (latitude != null && longitude != null ? { latitude, longitude } : remembered),
    [latitude, longitude, remembered],
  );
  const focus = ranked.find((row) => String(row.item.id) === selected)?.item
    || (origin ? null : ranked.find((row) => row.item.latitude != null)?.item);

  return (
    <ClientOnly>
    <WebPage title="Mapa" lede="Salony beauty i wellness, które możesz umówić online.">
      <Seo title="Mapa" description="Mapa salonów Sessly." path="/map" />
      {loading ? <ActivityIndicator color="#6d28d9" style={{ marginTop: 24 }} /> : null}
      {error ? <Text style={{ color: '#9f1239', fontWeight: '700', marginTop: 12 }}>{error}</Text> : null}
      <Pressable
        onPress={() => { void request(); }}
        disabled={busy}
        accessibilityRole="button"
        style={{ alignSelf: 'flex-start', marginTop: 12, minHeight: 40, paddingHorizontal: 12, borderRadius: 999, backgroundColor: '#f3eefe' }}
      >
        <Text style={{ color: '#4c1d95', fontWeight: '800', lineHeight: 40 }}>
          {busy ? 'Szukam lokalizacji…' : place?.status === 'denied' ? 'Lokalizacja wyłączona — spróbuj ponownie' : 'Użyj mojej lokalizacji'}
        </Text>
      </Pressable>
      <View testID="sessly-map-frame" style={{ height: 420, minHeight: 420, borderRadius: 20, overflow: 'hidden', marginTop: 16, backgroundColor: '#e7eef2' }}>
        <OsmMapView
          center={{
            latitude: origin?.latitude ?? (focus?.latitude != null ? Number(focus.latitude) : 54.46),
            longitude: origin?.longitude ?? (focus?.longitude != null ? Number(focus.longitude) : 17.03),
          }}
          zoom={origin ? 13 : 12}
          markers={markers}
          userLocation={origin}
          onMarkerPress={(id) => setSelected(id)}
          style={{ flex: 1 }}
        />
      </View>
      <Text style={{ marginTop: 8, color: '#5c5670', fontSize: 13, fontWeight: '700' }}>
        Dane mapy © OpenStreetMap
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 16 }}>
        {ranked.map(({ item, km }) => (
          <View key={item.id} style={{ flexGrow: 1, flexBasis: 280 }}>
            <SalonCard salon={salonCardFromBusiness(item)} distance={km == null ? null : formatKm(km)} />
          </View>
        ))}
      </View>
    </WebPage>
    </ClientOnly>
  );
}
