import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { RemoteImage as Image } from '../RemoteImage';
import { serviceWord } from '../../utils/plural';
import { useLocale } from '../../contexts/LocaleContext';
import { copy } from '../../web-landing/locale';

export type SalonCardData = {
  name: string;
  slug: string;
  category?: string | null;
  city?: string | null;
  address?: string | null;
  cover?: string | null;
  servicesCount?: number | null;
  description?: string | null;
};

type Props = {
  salon: SalonCardData;
  favorite?: boolean;
  onToggleFavorite?: () => void;
  /** Desktop home: image on the left, details on the right, like the landing. */
  featured?: boolean;
  distance?: string | null;
};

export function SalonCard({ salon, favorite, onToggleFavorite, featured = false, distance }: Props) {
  const { language } = useLocale();
  const initial = (salon.name || '?').trim().charAt(0).toUpperCase();
  const place = [salon.address, salon.city].filter(Boolean).join(', ') || salon.city || '';
  return (
    <View style={[styles.card, featured && styles.feature]} testID={featured ? 'salon-card-feature' : 'salon-card-grid'}>
      <Link href={`/business/${salon.slug}` as never} style={styles.hit} accessibilityLabel={salon.name}>
        <View style={[styles.media, featured && styles.featureMedia]} testID="salon-media">
          {salon.cover ? (
            <Image source={{ uri: salon.cover }} style={styles.photo} contentFit="cover" contentPosition="center" />
          ) : (
            <View style={styles.fallback}>
              <Text style={styles.fallbackText}>{initial}</Text>
            </View>
          )}
        </View>
        <View style={styles.body} testID="salon-body">
          {salon.category ? <Text style={styles.kicker}>{salon.category}</Text> : null}
          <Text style={styles.name} numberOfLines={2}>{salon.name}</Text>
          {salon.description ? <Text style={styles.desc} numberOfLines={2}>{salon.description}</Text> : null}
          {place ? <Text style={styles.addr} numberOfLines={1}>{distance ? `${distance} · ${place}` : place}</Text> : distance ? <Text style={styles.addr}>{distance}</Text> : null}
          {salon.servicesCount ? (
            <Text style={styles.meta}>{`${salon.servicesCount} ${serviceWord(salon.servicesCount, language)}`}</Text>
          ) : null}
          <Text style={styles.cta}>{copy(language, 'landing.book')}</Text>
        </View>
      </Link>
      {onToggleFavorite ? (
        <Pressable
          style={styles.heart}
          onPress={(event) => {
            event.preventDefault?.();
            onToggleFavorite();
          }}
          accessibilityRole="button"
          accessibilityLabel={favorite ? copy(language, 'landing.favoriteRemove') : copy(language, 'landing.favoriteAdd')}
        >
          <Text style={[styles.heartIcon, favorite && styles.heartOn]}>{favorite ? '♥' : '♡'}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function salonCardFromBusiness(business: {
  name: string;
  slug: string;
  category_label?: string | null;
  category?: string | null;
  city?: string | null;
  address?: string | null;
  address_line1?: string | null;
  cover_image?: string | null;
  logo_url?: string | null;
  services_count?: number | null;
  localized_description?: string | null;
  description?: string | null;
}): SalonCardData {
  return {
    name: business.name,
    slug: business.slug,
    category: business.category_label || business.category || null,
    city: business.city,
    address: business.address || business.address_line1 || null,
    cover: business.cover_image || business.logo_url || null,
    servicesCount: business.services_count,
    description: business.localized_description || business.description || null,
  };
}

const styles = StyleSheet.create({
  card: {
    flexGrow: 0,
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#fff',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#e6e1f0',
    overflow: 'hidden',
    position: 'relative',
  },
  feature: { maxWidth: '100%', width: '100%' },
  hit: { flex: 1 },
  media: { width: '100%', aspectRatio: 3 / 2, backgroundColor: '#e6ebef', overflow: 'hidden' },
  featureMedia: {},
  photo: { width: '100%', height: '100%' },
  fallback: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f3eefe' },
  fallbackText: { fontSize: 32, fontWeight: '800', color: '#6d28d9' },
  body: { padding: 14, gap: 4 },
  kicker: { color: '#6d28d9', fontSize: 13, fontWeight: '800' },
  name: { color: '#16141f', fontSize: 17, fontWeight: '800', letterSpacing: -0.3 },
  desc: { color: '#3f3a4c', fontSize: 14, fontWeight: '600', lineHeight: 20 },
  addr: { color: '#3f3a4c', fontSize: 14, fontWeight: '600' },
  meta: { color: '#16141f', fontSize: 14, fontWeight: '800', marginTop: 4 },
  cta: { color: '#6d28d9', fontWeight: '800', marginTop: 8, fontSize: 15 },
  heart: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.94)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heartIcon: { fontSize: 20, color: '#16141f' },
  heartOn: { color: '#e11d48' },
});
