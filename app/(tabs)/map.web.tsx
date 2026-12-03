import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { getBusinesses } from '../../api/business';
import { OsmMapView } from '../../components/OsmMapView';
import { Seo } from '../../components/Seo';
import { SalonCard, salonCardFromBusiness } from '../../components/web/SalonCard';
import { WebPage } from '../../components/web/WebShell';
import type { Business } from '../../types/api';

export default function WebMap() {
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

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

  const focus = businesses.find((item) => String(item.id) === selected) || businesses.find((item) => item.latitude != null);

  return (
    <WebPage title="Mapa" lede="Salony beauty i wellness, które możesz umówić online.">
      <Seo title="Mapa" description="Mapa salonów Sessly." path="/map" />
      {loading ? <ActivityIndicator color="#6d28d9" style={{ marginTop: 24 }} /> : null}
      {error ? <Text style={{ color: '#9f1239', fontWeight: '700', marginTop: 12 }}>{error}</Text> : null}
      <View style={{ height: 420, borderRadius: 20, overflow: 'hidden', marginTop: 16, backgroundColor: '#e7eef2' }}>
        <OsmMapView
          center={{
            latitude: focus?.latitude != null ? Number(focus.latitude) : 54.46,
            longitude: focus?.longitude != null ? Number(focus.longitude) : 17.03,
          }}
          zoom={focus ? 12 : 6}
          markers={markers}
          onMarkerPress={(id) => setSelected(id)}
          style={{ flex: 1 }}
        />
      </View>
      <Text style={{ marginTop: 8, color: '#5c5670', fontSize: 13, fontWeight: '700' }}>
        Dane mapy © OpenStreetMap
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 16 }}>
        {businesses.map((item) => (
          <View key={item.id} style={{ flexGrow: 1, flexBasis: 280 }}>
            <SalonCard salon={salonCardFromBusiness(item)} />
          </View>
        ))}
      </View>
    </WebPage>
  );
}
