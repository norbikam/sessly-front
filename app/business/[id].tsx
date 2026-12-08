import React, { useEffect, useMemo, useRef, useState } from 'react';
import { 
  View, Text, StyleSheet, ScrollView, ActivityIndicator, 
  TouchableOpacity, Platform, Linking, Share,
  Animated, Pressable, TextInput, Modal,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { goBackToApp } from '../../utils/navigation';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { RemoteImage as Image } from '../../components/RemoteImage';
import Colors from '../../constants/Colors';
import { addBusinessReview, getBusinessDetail, getBusinessReviews, updateBusinessReview } from '../../api/business';
import { createAppointment } from '../../api/appointments';
import { healthConsentFields } from '../../api/compliance';
import { formatApiError } from '../../api/errors';
import { isMedicalCategory } from '../../constants/legalVersions';
import { MEDICAL_REVIEW_HINT, reviewAuthor } from '../../constants/legalUi';
import { ContentReportModal } from '../../components/legal/ContentReportModal'; 
import { useAuth } from '../../contexts/AuthContext';
import { useFavorites } from '../../contexts/FavoritesContext';
import { useLocale } from '../../contexts/LocaleContext';
import { useResponsive } from '../../hooks/useResponsive';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import BookingModal from '../../components/booking/BookingModal';
import OpeningHoursCard from '../../components/business/OpeningHoursCard';
import { WebLightbox } from '../../components/salon/WebLightbox';
import type { LightboxImage } from '../../components/salon/lightboxTypes';
import { WebSalonCover } from '../../components/salon/WebSalonCover';
import { Business, Review, Service, ServiceOption } from '../../types/api';
import { formatMoney, formatServicePrice, getServicePrice, isIndividuallyPriced } from '../../utils/currency';
import { localizedDescription, localizedName } from '../../utils/localized';
import { notify, showAlert } from '../../utils/notify';
import { bookedServicesLabel } from '../../utils/cartCopy';
import { serviceAccusative } from '../../utils/plural';
import { googleCalendarUrl } from '../../utils/calendarLink';
import { getFollowing, toggleFollowing } from '../../api/following';
import { buildServiceGroups, filterServiceGroups } from '../../utils/serviceGroups';
import { StarRating } from '../../components/ui/StarRating';
import { LoginRequiredModal } from '../../components/ui/LoginRequiredModal';
import { Seo } from '../../components/Seo';
import { isAllowedWebsiteUrl, safeTelUrl } from '../../utils/safeUrl';

type CartItem = { service: Service; option?: ServiceOption };

const cartItemKey = (item: CartItem) =>
  `${item.service.id}:${item.option?.id || ''}`;

const activeServiceOptions = (service: Service) =>
  (service.options || []).filter((item) => item.is_active !== false);

function AnimatedHeart({ isFavorite, onPress }: { isFavorite: boolean; onPress: () => void }) {
  const scale = useState(new Animated.Value(1))[0];
  const handlePress = () => {
    Animated.sequence([
      Animated.timing(scale, { toValue: 1.3, duration: 100, useNativeDriver: true }),
      Animated.timing(scale, { toValue: 1, duration: 100, useNativeDriver: true }),
    ]).start();
    onPress();
  };
  return (
    <Pressable onPress={handlePress} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
      <Animated.View style={{ transform: [{ scale }] }}>
        <Ionicons name={isFavorite ? "heart" : "heart-outline"} size={26} color={isFavorite ? "#EF4444" : Colors.light.text} />
      </Animated.View>
    </Pressable>
  );
}

export default function BusinessDetailScreen() {
  const params = useLocalSearchParams();
  const id = params.id;
  const isPreview = params.preview === '1' || params.preview === 'true';
  const router = useRouter();
  const { isDesktopUp: isDesktop, width } = useResponsive();
  const serviceBasis = width >= 1280 ? 320 : 420;
  const insets = useSafeAreaInsets();
  const { isLoggedIn, user } = useAuth();
  const { currency, language, t } = useLocale();
  const { isFavorite, toggleFavorite } = useFavorites();
  
  const [business, setBusiness] = useState<Business | null>(null);
  const [loading, setLoading] = useState(true);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [editingReview, setEditingReview] = useState<Review | null>(null);
  const [logoBroken, setLogoBroken] = useState(false);
  const [following, setFollowing] = useState(false);
  const [changingFollowing, setChangingFollowing] = useState(false);
  
  // Booking State
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const cartServiceIds = useMemo(() => cart.map((item) => String(item.service.id)), [cart]);
  const cartOptionIds = useMemo(
    () => cart.map((item) => item.option?.id || null),
    [cart],
  );
  const cartMinutes = useMemo(
    () =>
      cart.reduce(
        (sum, item) =>
          sum
          + (item.option?.effective_duration_minutes
            || item.option?.duration_minutes
            || item.service.duration_minutes
            || 0),
        0,
      ),
    [cart],
  );
  const cartPriceLabel = useMemo(() => {
    const amounts = cart.map((item) => (
      item.option ? getServicePrice(item.option, currency) : getServicePrice(item.service, currency)
    ));
    if (!amounts.length || amounts.some((amount) => amount == null)) {
      return t('booking.menuPrice');
    }
    const total = amounts.reduce((sum, amount) => (sum || 0) + (amount || 0), 0);
    return formatMoney(total, currency);
  }, [cart, currency, t]);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const bookingLock = useRef(false);
  const [cartExpanded, setCartExpanded] = useState(false);
  const [optionPickerService, setOptionPickerService] = useState<Service | null>(null);
  const [loginPromptVisible, setLoginPromptVisible] = useState(false);
  const [reportTarget, setReportTarget] = useState<{ type: 'business' | 'review' | 'image'; id: string; label: string } | null>(null);
  const [previewImage, setPreviewImage] = useState<{ id: string; url: string } | null>(null);
  const [webPreview, setWebPreview] = useState<{ images: LightboxImage[]; index: number } | null>(null);
  const [serviceQuery, setServiceQuery] = useState('');
  const [collapsedCategories, setCollapsedCategories] = useState<Record<string, boolean>>({});
  // Preview shows customer UI for owners; real booking stays for customers/guests.
  const showCustomerUi =
    isPreview || (user?.role !== 'business_owner' && user?.role !== 'staff');
  const canBook = showCustomerUi && !isPreview;

  useEffect(() => {
    const loadBusiness = async () => {
      try {
        const data = await getBusinessDetail(String(id));
        if (!data || Array.isArray(data) || !data.id) {
          setBusiness(null);
          return;
        }
        setBusiness(data);
        setReviews(await getBusinessReviews(data.slug));
        if (isLoggedIn && user?.role === 'customer') {
          const followed = await getFollowing();
          setFollowing(followed.some((item) => String(item.id) === String(data.id)));
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    if (id) loadBusiness();
  }, [id, isLoggedIn, user?.role, language]);

  const handleFollowing = async () => {
    if (!business) return;
    if (!isLoggedIn) {
      router.push('/(auth)/login');
      return;
    }
    try {
      setChangingFollowing(true);
      const result = await toggleFollowing(String(business.id));
      setFollowing(result.is_following);
      notify(
        result.is_following ? t('business.followOn') : t('business.followOff'),
        result.is_following ? t('business.followOnHint') : t('business.followOffHint'),
      );
    } catch {
      notify(t('common.error'), t('business.followError'));
    } finally {
      setChangingFollowing(false);
    }
  };

  const handleReviewSubmit = async () => {
    if (!business) return;
    try {
      setSubmittingReview(true);
      if (editingReview) {
        const review = await updateBusinessReview(business.slug, editingReview.id, {
          rating: reviewRating,
          comment: reviewComment.trim(),
        });
        setReviews((current) => current.map((item) => item.id === review.id ? review : item));
        setEditingReview(null);
        notify('Zapisano', 'Twoja opinia została zaktualizowana.');
      } else {
        const review = await addBusinessReview(business.slug, {
          rating: reviewRating,
          comment: reviewComment.trim(),
        });
        setReviews((current) => [review, ...current]);
        setBusiness({ ...business, can_review: false });
        notify('Dziękujemy', 'Twoja opinia została dodana.');
      }
      setReviewComment('');
    } catch (error: any) {
      notify(
        'Nie udało się zapisać opinii',
        formatApiError(error, 'Nie udało się zapisać opinii.')
      );
    } finally {
      setSubmittingReview(false);
    }
  };

  const toggleCartItem = (service: Service, option?: ServiceOption) => {
    const next: CartItem = { service, option };
    const key = cartItemKey(next);
    setCart((prev) => {
      if (prev.some((item) => cartItemKey(item) === key)) {
        return prev.filter((item) => cartItemKey(item) !== key);
      }
      return [...prev, next];
    });
  };

  const handleBook = (service: Service) => {
    if (isPreview) {
      notify('Podgląd', 'To tylko podgląd wizytówki — klienci mogą tu dodawać usługi do koszyka.');
      return;
    }
    if (!showCustomerUi) {
      notify('Konto firmowe', 'Zaloguj się na konto klienta, żeby zarezerwować wizytę.');
      return;
    }
    if (!canBook) {
      notify('Konto firmowe', 'Zaloguj się na konto klienta, żeby zarezerwować wizytę.');
      return;
    }
    if (!isLoggedIn) {
      setLoginPromptVisible(true);
      return;
    }
    const options = activeServiceOptions(service);
    if (options.length) {
      const already = cart.filter((item) => String(item.service.id) === String(service.id));
      if (already.length === options.length) {
        setCart((prev) => prev.filter((item) => String(item.service.id) !== String(service.id)));
        return;
      }
      setOptionPickerService(service);
      return;
    }
    toggleCartItem(service);
  };

  const openCartBooking = () => {
    if (!cart.length) return;
    if (!isLoggedIn) {
      setLoginPromptVisible(true);
      return;
    }
    setSelectedService(cart[0].service);
    setCartExpanded(false);
    setShowBookingModal(true);
  };

  const goToLogin = () => {
    setLoginPromptVisible(false);
    router.push('/(auth)/login');
  };

  const removeCartItem = (item: CartItem) => {
    const key = cartItemKey(item);
    setCart((prev) => prev.filter((row) => cartItemKey(row) !== key));
  };

  // ✅ PODPIĘTE PRAWDZIWE API REZERWACJI
  const handleBookingConfirm = async (
    date: string,
    time: string,
    staffId?: string,
    extra?: { notes?: string; healthConsent?: boolean },
  ) => {
    if (!business || !selectedService || bookingLock.current) return;
    bookingLock.current = true;
    setBookingSubmitting(true);
    const booked = cart.length;
    const minutes = cart.reduce((sum, item) => (
      sum + (item.option?.effective_duration_minutes || item.option?.duration_minutes || item.service.duration_minutes || 0)
    ), 0);

    try {
      const businessSlug = business.slug || String(business.id);
      const medical = isMedicalCategory(business.category);
      const created = await createAppointment(businessSlug, {
        service_ids: cart.map((item) => String(item.service.id)),
        service_option_ids: cartOptionIds,
        date,
        start_time: time,
        staff_id: staffId,
        notes: extra?.notes,
        ...(medical && extra?.healthConsent ? healthConsentFields() : {}),
      });
      const appointmentId = (created as { id?: string; data?: { id?: string } })?.id
        || (created as { data?: { id?: string } })?.data?.id;

      setShowBookingModal(false);
      setCart([]);
      const summary = `Wizyta (${bookedServicesLabel(booked || 1, language)}) została zapisana na ${date} o ${time}. Czeka na zatwierdzenie.`;
      const calendarUrl = googleCalendarUrl({
        title: business.name,
        date,
        time,
        minutes: minutes || selectedService.duration_minutes || 60,
        details: summary,
        location: [business.address_line1, business.city].filter(Boolean).join(', '),
      });
      await showAlert({
        title: 'Rezerwacja wysłana',
        message: summary,
        tone: 'success',
        actions: [
          {
            label: 'Dodaj do kalendarza',
            style: 'primary',
            onPress: () => { void Linking.openURL(calendarUrl); },
          },
          ...(appointmentId
            ? [{
              label: 'Zobacz wizytę',
              style: 'cancel' as const,
              onPress: () => router.push(`/appointment/${appointmentId}` as never),
            }]
            : []),
          { label: 'OK', style: 'cancel' },
        ],
      });
    } catch (error: any) {
      const code = error?.response?.data?.error?.code || error?.code;
      const message = formatApiError(error, 'Nie udało się zarezerwować wizyty. Spróbuj ponownie.');
      if (code === 'EMAIL_NOT_VERIFIED') {
        await showAlert({
          title: 'Potwierdź e-mail',
          message: 'Żeby umówić wizytę, potwierdź adres e-mail (link w wiadomości).',
          tone: 'error',
          actions: [
            { label: 'Anuluj', style: 'cancel' },
            {
              label: 'Potwierdź teraz',
              style: 'primary',
              onPress: () => router.push({
                pathname: '/(auth)/verify-email',
                params: { email: user?.email || '' },
              } as never),
            },
          ],
        });
      } else {
        await showAlert({ title: 'Błąd', message, tone: 'error' });
      }
    } finally {
      bookingLock.current = false;
      setBookingSubmitting(false);
    }
  };

  const handleShare = async () => {
    if (!business) return;
    try {
      await Share.share({
        message: `Sprawdź ${business.name} na Sessly! Najlepsze usługi w okolicy.`,
        title: `${business.name} - Sessly`
      });
    } catch (error) {
      console.error(error);
    }
  };

  const services = useMemo(
    () => ((business as { services?: Service[] } | null)?.services || []) as Service[],
    [business],
  );
  const serviceGroups = useMemo(() => {
    const categories = Array.from(
      new Map(
        services
          .map((service) => service.category)
          .filter(Boolean)
          .map((category) => [String(category!.id), category!]),
      ).values(),
    );
    return filterServiceGroups(
      buildServiceGroups(services, categories, t('booking.uncategorized')),
      serviceQuery,
    );
  }, [services, serviceQuery, t]);

  const toggleCategory = (id: string) => {
    setCollapsedCategories((current) => ({ ...current, [id]: !current[id] }));
  };

  const routeSlug = String(id || '');

  if (loading) {
    return (
      <View style={styles.center}>
        <Seo
          title="Salon"
          description="Wizytówka salonu w Sessly — rezerwacja wizyt online."
          path={routeSlug ? `/business/${routeSlug}` : undefined}
        />
        <ActivityIndicator size="large" color={Colors.light.accent} />
      </View>
    );
  }

  if (!business) {
    return (
      <View style={styles.center}>
        <Seo
          title="Nie znaleziono salonu"
          description="Ta wizytówka nie jest dostępna w Sessly."
          path={routeSlug ? `/business/${routeSlug}` : undefined}
          noindex
        />
        <Ionicons name="storefront-outline" size={64} color="#CBD5E1" />
        <Text style={styles.errorText}>Nie znaleziono biznesu.</Text>
        <TouchableOpacity style={styles.backBtn} onPress={() => goBackToApp(router, '/(tabs)')}>
          <Text style={styles.backBtnText}>Powrót do strony głównej</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const hours = (business as any).opening_hours || [];
  const address = `${business.address_line1 || ''}, ${(business as any).city || ''}`.replace(/^,\s*/, '').replace(/,\s*$/, '');
  const businessId = String(business.id);
  const favorite = isFavorite(businessId);

  const coverUri = business.cover_image || null;
  const publicName = localizedName(business, language) || business.name;
  const publicDescription = localizedDescription(business, language)
    || `${publicName} — rezerwacja wizyt w Sessly.`;
  const web = Platform.OS === 'web';
  const salonMedia: LightboxImage[] = [
    ...(coverUri ? [{ id: 'cover', url: coverUri, label: `${publicName} — zdjęcie` }] : []),
    ...(business.logo_url ? [{ id: 'logo', url: business.logo_url, label: `${publicName} — logo` }] : []),
    ...((business.images || [])
      .filter((image) => image.url && !(image.is_cover && coverUri))
      .map((image) => ({ id: String(image.id), url: image.url, label: image.caption || `${publicName} — galeria` }))),
  ];
  const serviceMedia: LightboxImage[] = services.flatMap((service) => (
    service.image_url
      ? [{ id: `service-${service.id}`, url: service.image_url, label: localizedName(service, language) || service.name }]
      : []
  ));
  const openWebGallery = (images: LightboxImage[], index: number) => {
    if (!images.length) return;
    setWebPreview({ images, index: Math.max(0, Math.min(index, images.length - 1)) });
  };

  return (
    <View style={styles.container}>
      <Seo
        title={publicName}
        description={publicDescription}
        path={`/business/${business.slug}`}
        image={business.cover_image || business.logo_url || undefined}
        noindex={isPreview || business.is_active === false}
      />
      {isPreview ? (
        <View style={styles.previewBanner}>
          <Ionicons name="eye-outline" size={18} color="#fff" />
          <Text style={styles.previewBannerText}>Podgląd wizytówki · tak widzą Cię klienci</Text>
          <TouchableOpacity onPress={() => goBackToApp(router, '/(tabs)')} hitSlop={10}>
            <Text style={styles.previewBannerClose}>Zamknij</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      <ScrollView 
        contentContainerStyle={[styles.scrollContent, isDesktop && styles.scrollDesktop]}
        showsVerticalScrollIndicator={false}
      >
        <View style={isDesktop ? styles.desktopShell : undefined}>
        {web ? (
          <WebSalonCover
            uri={coverUri}
            label={publicName}
            onOpen={coverUri ? () => openWebGallery(salonMedia, 0) : undefined}
          />
        ) : (
        <View style={[styles.coverImage, isDesktop && styles.coverImageDesktop, { backgroundColor: business.brand_color || '#B8A3E0' }]}>
          {coverUri ? (
            <Image
              source={{ uri: coverUri }}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
              contentPosition="center"
            />
          ) : (
            <Ionicons name="storefront" size={80} color="rgba(255,255,255,0.4)" />
          )}
          <LinearGradient
            colors={['transparent', 'rgba(0,0,0,0.6)']}
            style={styles.imageGradient}
          />
          <View style={[styles.topNav, { top: Math.max(insets.top, 12) }]}>
            <TouchableOpacity style={styles.navBtn} onPress={() => goBackToApp(router, '/(tabs)')}>
              <Ionicons name="arrow-back" size={24} color={Colors.light.text} />
            </TouchableOpacity>
            <View style={styles.topNavRight}>
              <TouchableOpacity style={styles.navBtn} onPress={handleShare}>
                <Ionicons name="share-outline" size={24} color={Colors.light.text} />
              </TouchableOpacity>
              <View style={styles.navBtn}>
                <AnimatedHeart
                  isFavorite={favorite}
                  onPress={() => toggleFavorite(business as any)}
                />
              </View>
            </View>
          </View>
        </View>
        )}

        {/* Główne informacje */}
        <View style={[styles.mainInfoCard, isDesktop && styles.webCard]}>
          <View style={styles.titleRow}>
            {business.logo_url && !logoBroken ? (
              web ? (
                <TouchableOpacity
                  onPress={() => openWebGallery(salonMedia, salonMedia.findIndex((item) => item.id === 'logo'))}
                  accessibilityRole="button"
                  accessibilityLabel="Powiększ logo salonu"
                >
                  <Image source={{ uri: business.logo_url }} style={styles.logoAvatar} contentFit="cover" contentPosition="center" onError={() => setLogoBroken(true)} />
                </TouchableOpacity>
              ) : (
                <Image source={{ uri: business.logo_url }} style={styles.logoAvatar} contentFit="cover" contentPosition="center" onError={() => setLogoBroken(true)} />
              )
            ) : (
              <View style={[styles.logoAvatar, styles.logoAvatarFallback, { backgroundColor: business.brand_color || '#EDE9FE' }]}>
                <Text style={styles.logoAvatarLetter}>{(business.name || '?').slice(0, 1).toUpperCase()}</Text>
              </View>
            )}
            <Text style={styles.title}>{business.name}</Text>
            <TouchableOpacity
              onPress={() => setReportTarget({ type: 'business', id: String(business.id), label: business.name })}
              style={styles.reportProfile}
            >
              <Text style={styles.reportProfileText}>{t('business.report')}</Text>
            </TouchableOpacity>
          </View>
          {address ? (
            <View style={styles.infoRow}>
              <Ionicons name="location" size={16} color={Colors.light.accent} />
              <Text style={styles.infoText}>{address}</Text>
            </View>
          ) : null}

          <View style={[styles.actionRow, isDesktop && styles.actionRowDesktop]}>
            {showCustomerUi ? (
              <TouchableOpacity
                style={[styles.actionBtn, isDesktop && styles.actionBtnDesktop, following && { backgroundColor: Colors.light.accent }]}
                onPress={() => {
                  if (isPreview) {
                    notify('Podgląd', 'Obserwowanie działa u klientów — tu tylko podgląd.');
                    return;
                  }
                  void handleFollowing();
                }}
                disabled={changingFollowing}
              >
                {changingFollowing
                  ? <ActivityIndicator size="small" color="#fff" />
                  : <Ionicons name={following ? 'notifications' : 'notifications-outline'} size={18} color="#fff" />}
                <Text style={styles.actionBtnText} numberOfLines={1}>{following ? t('business.following') : t('business.follow')}</Text>
              </TouchableOpacity>
            ) : null}
            {business.phone_number && safeTelUrl(business.phone_number) && (
              <TouchableOpacity style={[styles.actionBtn, isDesktop && styles.actionBtnDesktop]} onPress={() => Linking.openURL(safeTelUrl(business.phone_number) as string)}>
                <Ionicons name="call-outline" size={18} color="#fff" />
                <Text style={styles.actionBtnText} numberOfLines={1}>{t('business.call')}</Text>
              </TouchableOpacity>
            )}
            
            <TouchableOpacity 
              style={[styles.actionBtn, styles.actionBtnSecondary, isDesktop && styles.actionBtnDesktop]} 
              onPress={() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address || business.name)}`)}
            >
              <Ionicons name="map-outline" size={18} color={Colors.light.accent} />
              <Text style={[styles.actionBtnText, { color: Colors.light.accent }]} numberOfLines={1}>{t('business.directions')}</Text>
            </TouchableOpacity>

            {isAllowedWebsiteUrl((business as { website_url?: string }).website_url) && (
              <TouchableOpacity
                style={[styles.actionBtn, styles.actionBtnSecondary, isDesktop && styles.actionBtnDesktop]}
                onPress={() => Linking.openURL(String((business as { website_url?: string }).website_url).trim())}
              >
                <Ionicons name="globe-outline" size={18} color={Colors.light.accent} />
                <Text style={[styles.actionBtnText, { color: Colors.light.accent }]} numberOfLines={1}>WWW</Text>
              </TouchableOpacity>
            )}
          </View>

          {localizedDescription(business, language) ? (
            <View style={styles.descSection}>
              <Text style={styles.sectionTitle}>{t('business.about')}</Text>
              <Text style={styles.descText}>{localizedDescription(business, language)}</Text>
            </View>
          ) : null}

        </View>

        {(() => {
          const galleryImages = (business.images || []).filter((image) => !image.is_cover);
          if (!galleryImages.length) return null;
          return (
            <View style={[styles.gallerySection, isDesktop && styles.webCard]}>
              <Text style={[styles.sectionTitle, { paddingHorizontal: isDesktop ? 0 : 24 }]}>{t('business.gallery')}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.galleryRow}>
                {galleryImages.map((image) => (
                  <TouchableOpacity
                    key={image.id}
                    onPress={() => {
                      if (web) {
                        const index = salonMedia.findIndex((item) => item.id === String(image.id));
                        openWebGallery(salonMedia, index === -1 ? 0 : index);
                        return;
                      }
                      setPreviewImage({ id: String(image.id), url: image.url });
                    }}
                    accessibilityLabel="Powiększ zdjęcie"
                  >
                    <Image
                      source={{ uri: image.url }}
                      style={[styles.galleryImage, web && styles.galleryImageWeb]}
                      contentFit="cover"
                      contentPosition="center"
                    />
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          );
        })()}

        {hours.length > 0 && (
          <View style={[styles.hoursSection, isDesktop && styles.webCard]}>
            <OpeningHoursCard hours={hours} />
          </View>
        )}

        {/* Sekcja Usług */}
        <View style={[styles.servicesSection, isDesktop && styles.webCard]}>
          <Text style={styles.sectionTitle}>{t('booking.selectService')}</Text>

          {services.length > 0 ? (
            <View style={styles.serviceSearchWrap}>
              <Ionicons name="search-outline" size={18} color="#94A3B8" />
              <TextInput
                style={styles.serviceSearchInput}
                value={serviceQuery}
                onChangeText={setServiceQuery}
                placeholder={t('booking.searchServices')}
                placeholderTextColor="#94A3B8"
                autoCorrect={false}
                autoCapitalize="none"
                clearButtonMode="while-editing"
              />
              {serviceQuery ? (
                <TouchableOpacity onPress={() => setServiceQuery('')} hitSlop={8}>
                  <Ionicons name="close-circle" size={18} color="#94A3B8" />
                </TouchableOpacity>
              ) : null}
            </View>
          ) : null}

          {services.length === 0 ? (
            <View style={styles.emptyServices}>
              <Ionicons name="cut-outline" size={40} color="#CBD5E1" />
              <Text style={styles.descText}>{t('booking.noServices')}</Text>
            </View>
          ) : serviceGroups.length === 0 ? (
            <View style={styles.emptyServices}>
              <Ionicons name="search-outline" size={40} color="#CBD5E1" />
              <Text style={styles.descText}>{t('booking.noSearchResults')}</Text>
            </View>
          ) : (
            serviceGroups.map((group) => {
              const collapsed = Boolean(collapsedCategories[group.id]);
              return (
                <View key={group.id} style={styles.serviceCategoryBlock}>
                  <View style={[styles.serviceCategoryAccent, { backgroundColor: group.color }]} />
                  <TouchableOpacity
                    style={styles.serviceCategoryHeader}
                    onPress={() => toggleCategory(group.id)}
                    activeOpacity={0.75}
                  >
                    <View style={[styles.serviceCategoryDot, { backgroundColor: group.color }]} />
                    <Text style={styles.serviceCategoryTitle}>{group.name}</Text>
                    <View style={styles.serviceCategoryCountPill}>
                      <Text style={styles.serviceCategoryCount}>{group.services.length}</Text>
                    </View>
                    <Ionicons
                      name={collapsed ? 'chevron-down' : 'chevron-up'}
                      size={18}
                      color="#64748B"
                    />
                  </TouchableOpacity>

                  {!collapsed ? (
                    <View style={[styles.serviceGrid, (isDesktop || web) && styles.serviceGridDesktop]}>
                      {group.services.map((service: Service) => {
                        const options = activeServiceOptions(service);
                        const inCart = cart.some((item) => String(item.service.id) === String(service.id));
                        const promotionActive = Boolean(
                          service.promotional_price_amount
                          && (!service.promotion_valid_until || new Date(service.promotion_valid_until) >= new Date())
                        );
                        const ServiceCard = web ? View : TouchableOpacity;
                        return (
                          <ServiceCard
                            key={service.id}
                            style={[
                              styles.serviceItem,
                              isDesktop && styles.serviceItemDesktop,
                              isDesktop && { flexBasis: serviceBasis },
                              web && styles.serviceItemWeb,
                              inCart && styles.serviceItemActive,
                            ]}
                            {...(web ? {} : {
                              onPress: () => handleBook(service),
                              activeOpacity: 0.7,
                              disabled: !showCustomerUi,
                            })}
                          >
                            <View style={[styles.serviceMain, (isDesktop || web) && styles.serviceMainDesktop]}>
                            {service.image_url ? (
                              web ? (
                                <Pressable
                                  onPress={() => {
                                    const index = serviceMedia.findIndex((item) => item.id === `service-${service.id}`);
                                    openWebGallery(serviceMedia, index === -1 ? 0 : index);
                                  }}
                                  accessibilityRole="button"
                                  accessibilityLabel={`Powiększ zdjęcie usługi ${localizedName(service, language)}`}
                                  style={styles.serviceThumbWeb}
                                >
                                  <Image
                                    source={{ uri: service.image_url }}
                                    style={styles.serviceThumbFill}
                                    contentFit="contain"
                                  />
                                </Pressable>
                              ) : (
                                <Image
                                  source={{ uri: service.image_url }}
                                  style={[styles.serviceThumb, isDesktop && styles.serviceThumbDesktop]}
                                  contentFit="cover"
                                />
                              )
                            ) : isDesktop || web ? (
                              <View style={[styles.serviceThumb, web ? styles.serviceThumbWeb : styles.serviceThumbDesktop, styles.serviceThumbFallback]}>
                                <Ionicons name="cut-outline" size={28} color="#A78BFA" />
                              </View>
                            ) : null}
                            <View style={styles.serviceDetails}>
                              <Text style={styles.serviceName} numberOfLines={2}>
                                {localizedName(service, language)}
                              </Text>
                              {localizedDescription(service, language) ? (
                                <Text style={styles.serviceDesc} numberOfLines={2}>
                                  {localizedDescription(service, language)}
                                </Text>
                              ) : null}
                              {options.length ? (
                                <Text style={styles.serviceDesc} numberOfLines={1}>
                                  {options.map((item) => localizedName(item, language)).join(' · ')}
                                </Text>
                              ) : null}
                              <View style={styles.serviceMeta}>
                                <Text style={styles.servicePrice}>
                                  {formatServicePrice(service, currency, {
                                    individuallyPricedLabel: t('booking.individuallyPriced'),
                                    priceOnRequestLabel: t('booking.priceOnRequest', 'Cena ustalana indywidualnie'),
                                    fromLabel: t('price.from'),
                                  })}
                                  {service.price_is_indicative && !isIndividuallyPriced(service) ? '*' : ''}
                                </Text>
                                {promotionActive && !options.length && !isIndividuallyPriced(service) ? (
                                  <Text style={styles.regularPrice}>
                                    {formatMoney(getServicePrice(service, currency, { preferPromo: false }), currency)}
                                  </Text>
                                ) : null}
                                <View style={styles.dot} />
                                <Text style={styles.serviceDuration}>
                                  {(service as any).duration_minutes || 60} min
                                </Text>
                              </View>
                              {isIndividuallyPriced(service) ? (
                                <Text style={styles.indicativeNote}>{t('booking.individuallyPricedNote')}</Text>
                              ) : service.price_is_indicative ? (
                                <Text style={styles.indicativeNote}>{t('booking.indicativePriceNote')}</Text>
                              ) : null}
                            </View>
                            </View>

                            {showCustomerUi ? (
                              web ? (
                                <TouchableOpacity
                                  style={[styles.bookBtn, isDesktop && styles.bookBtnDesktop, web && styles.bookBtnDesktop, inCart && styles.bookBtnActive]}
                                  onPress={() => handleBook(service)}
                                  disabled={!canBook}
                                  accessibilityRole="button"
                                >
                                  <Text style={[styles.bookBtnText, inCart && { color: '#fff' }]}>
                                    {inCart
                                      ? t('booking.inCart')
                                      : options.length
                                        ? t('booking.chooseOption')
                                        : t('booking.add')}
                                  </Text>
                                </TouchableOpacity>
                              ) : (
                              <View style={[styles.bookBtn, isDesktop && styles.bookBtnDesktop, inCart && styles.bookBtnActive]}>
                                <Text style={[styles.bookBtnText, inCart && { color: '#fff' }]}>
                                  {inCart
                                    ? t('booking.inCart')
                                    : options.length
                                      ? t('booking.chooseOption')
                                      : t('booking.add')}
                                </Text>
                              </View>
                              )
                            ) : null}
                          </ServiceCard>
                        );
                      })}
                    </View>
                  ) : null}
                </View>
              );
            })
          )}
        </View>

        <View style={[styles.reviewsSection, isDesktop && styles.webCard]}>
          <Text style={styles.sectionTitle}>{t('business.reviewsCount', undefined, { count: reviews.length })}</Text>
          {isMedicalCategory(business.category) ? <Text style={styles.indicativeNote}>{MEDICAL_REVIEW_HINT}</Text> : null}
          {(business.can_review && isLoggedIn) || editingReview ? (
            <View style={styles.reviewForm}>
              <Text style={styles.reviewFormTitle}>{editingReview ? t('business.editReview') : t('business.addReview')}</Text>
              <View style={styles.starsRow}>
                {[1, 2, 3, 4, 5].map((rating) => (
                  <TouchableOpacity key={rating} onPress={() => setReviewRating(rating)}>
                    <Ionicons name={rating <= reviewRating ? 'star' : 'star-outline'} size={28} color="#F59E0B" />
                  </TouchableOpacity>
                ))}
              </View>
              <TextInput
                style={styles.reviewInput}
                value={reviewComment}
                onChangeText={setReviewComment}
                placeholder={t('business.reviewPlaceholder')}
                multiline
              />
              <TouchableOpacity style={styles.reviewButton} onPress={handleReviewSubmit} disabled={submittingReview}>
                {submittingReview ? <ActivityIndicator color="#fff" /> : <Text style={styles.reviewButtonText}>{editingReview ? t('business.saveReview') : t('business.addReview')}</Text>}
              </TouchableOpacity>
              {editingReview ? (
                <TouchableOpacity onPress={() => { setEditingReview(null); setReviewComment(''); }}>
                  <Text style={styles.cancelEdit}>{t('business.cancelEdit')}</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          ) : null}
          {reviews.length ? reviews.map((review) => (
            <View key={review.id} style={styles.reviewItem}>
              <View style={styles.reviewHeader}>
                <Text style={styles.reviewAuthor}>
                  {reviewAuthor({
                    medical: isMedicalCategory(business.category),
                    firstName: review.customer_first_name,
                  })}
                </Text>
                <StarRating rating={review.rating} size={15} />
              </View>
              {(review.localized_comment || review.comment) ? (
                <Text style={styles.reviewText}>{review.localized_comment || review.comment}</Text>
              ) : null}
              <TouchableOpacity onPress={() => setReportTarget({ type: 'review', id: String(review.id), label: `${business.name} · opinia` })}>
                <Text style={{ color: '#64748B', fontWeight: '700', marginTop: 6 }}>{t('business.report')}</Text>
              </TouchableOpacity>
              {review.is_own ? (
                <TouchableOpacity
                  style={styles.editReviewBtn}
                  onPress={() => {
                    setEditingReview(review);
                    setReviewRating(review.rating);
                    setReviewComment(review.comment || '');
                  }}
                >
                  <Text style={styles.editReviewText}>{t('business.editReviewAction')}</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          )) : <Text style={styles.descText}>{t('business.noReviews')}</Text>}
        </View>
        </View>
      </ScrollView>

      {canBook && cart.length > 0 && (
        <View style={[styles.cartDock, isDesktop && styles.cartDockDesktop]}>
          {cartExpanded ? (
            <View style={[styles.cartPanel, isDesktop && styles.cartBarDesktopWidth]}>
              <View style={styles.cartPanelHeader}>
                <Text style={styles.cartPanelTitle}>{t('business.cartTitle')}</Text>
                <TouchableOpacity onPress={() => setCartExpanded(false)} hitSlop={12}>
                  <Ionicons name="chevron-down" size={22} color="#64748B" />
                </TouchableOpacity>
              </View>
              <ScrollView style={styles.cartPanelList} nestedScrollEnabled>
                {cart.map((item) => {
                  const minutes =
                    item.option?.effective_duration_minutes
                    || item.option?.duration_minutes
                    || item.service.duration_minutes
                    || 0;
                  const price = item.option
                    ? getServicePrice(item.option, currency)
                    : getServicePrice(item.service, currency);
                  return (
                    <View key={cartItemKey(item)} style={styles.cartPanelRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.cartPanelName} numberOfLines={1}>
                          {localizedName(item.service, language)}
                          {item.option
                            ? ` · ${localizedName(item.option, language)}`
                            : ''}
                        </Text>
                        <Text style={styles.cartPanelMeta}>
                          {minutes} min
                          {' · '}
                          {isIndividuallyPriced(item.service)
                            || (price == null && item.service.price_is_indicative)
                            ? t('booking.individuallyPriced')
                            : formatMoney(price, currency)}
                        </Text>
                      </View>
                      <TouchableOpacity
                        onPress={() => removeCartItem(item)}
                        hitSlop={10}
                        accessibilityLabel={t('business.cartRemove')}
                      >
                        <Ionicons name="trash-outline" size={20} color="#DC2626" />
                      </TouchableOpacity>
                    </View>
                  );
                })}
              </ScrollView>
              <TouchableOpacity style={styles.cartCheckoutBtn} onPress={openCartBooking}>
                <Text style={styles.cartBarText}>{t('business.cartCheckout')}</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={[styles.cartBar, isDesktop && styles.cartBarDesktopWidth]}
              onPress={() => setCartExpanded(true)}
              activeOpacity={0.9}
            >
              <View style={styles.cartBarLeft}>
                <View style={styles.cartBadge}>
                  <Text style={styles.cartBadgeText}>{cart.length}</Text>
                </View>
                <Text style={styles.cartBarText}>
                  {t('business.bookServices', undefined, {
                    count: cart.length,
                    label: serviceAccusative(cart.length, language),
                    minutes: cartMinutes,
                  })}
                </Text>
              </View>
              <Ionicons name="chevron-up" size={20} color="#fff" />
            </TouchableOpacity>
          )}
        </View>
      )}

      {canBook && showBookingModal && selectedService && (
        <BookingModal
          visible={showBookingModal}
          onClose={() => setShowBookingModal(false)}
          service={selectedService as any}
          serviceIds={cartServiceIds}
          serviceOptionIds={cartOptionIds}
          cartItems={cart.map((item) => {
            const price = item.option
              ? getServicePrice(item.option, currency)
              : getServicePrice(item.service, currency);
            return {
              service: item.service,
              optionName: item.option ? localizedName(item.option, language) : null,
              durationMinutes:
                item.option?.effective_duration_minutes
                || item.option?.duration_minutes
                || item.service.duration_minutes
                || 0,
              priceLabel:
                isIndividuallyPriced(item.service)
                || (price == null && item.service.price_is_indicative)
                  ? t('booking.individuallyPriced')
                  : formatMoney(price, currency),
            };
          })}
          business={business as any}
          submitting={bookingSubmitting}
          priceLabel={cartPriceLabel}
          durationLabel={`${cartMinutes} min`}
          cancellationNote={
            typeof (business as { change_min_hours?: number }).change_min_hours === 'number'
              ? `Zmiana i odwołanie możliwe do ${(business as { change_min_hours?: number }).change_min_hours} godz. przed wizytą.`
              : 'Zasady odwołania potwierdza salon. Limit godzin zobaczysz przy wizycie.'
          }
          onConfirm={handleBookingConfirm}
        />
      )}

      <LoginRequiredModal
        visible={loginPromptVisible}
        title={t('booking.loginRequiredTitle')}
        message={t('booking.loginRequiredBody')}
        cancelLabel={t('common.cancel')}
        confirmLabel={t('booking.loginCta')}
        onCancel={() => setLoginPromptVisible(false)}
        onConfirm={goToLogin}
      />

      {web ? (
        <WebLightbox
          images={webPreview?.images || []}
          index={webPreview ? webPreview.index : null}
          onClose={() => setWebPreview(null)}
          onIndex={(index) => setWebPreview((current) => current ? { ...current, index } : current)}
          onReport={(image) => {
            if (!business) return;
            const galleryIds = new Set((business.images || []).map((item) => String(item.id)));
            if (galleryIds.has(image.id)) {
              setReportTarget({ type: 'image', id: image.id, label: image.label || `${business.name} · zdjęcie` });
            } else {
              setReportTarget({ type: 'business', id: String(business.id), label: business.name });
            }
            setWebPreview(null);
          }}
        />
      ) : (
      <Modal visible={Boolean(previewImage)} transparent animationType="fade" onRequestClose={() => setPreviewImage(null)}>
        <View style={styles.photoOverlay}>
          <TouchableOpacity style={styles.photoClose} onPress={() => setPreviewImage(null)}>
            <Text style={styles.photoCloseText}>Zamknij</Text>
          </TouchableOpacity>
          {previewImage ? (
            <Image source={{ uri: previewImage.url }} style={styles.photoFull} contentFit="contain" />
          ) : null}
          <TouchableOpacity
            style={styles.photoReport}
            onPress={() => {
              if (!previewImage || !business) return;
              setReportTarget({ type: 'image', id: previewImage.id, label: `${business.name} · zdjęcie` });
              setPreviewImage(null);
            }}
          >
            <Text style={styles.photoReportText}>{t('business.report')}</Text>
          </TouchableOpacity>
        </View>
      </Modal>
      )}

      <ContentReportModal
        visible={Boolean(reportTarget)}
        targetType={reportTarget?.type || 'business'}
        targetId={reportTarget?.id || ''}
        targetLabel={reportTarget?.label || business?.name || 'treść'}
        defaultEmail={user?.email || ''}
        onClose={() => setReportTarget(null)}
      />

      {optionPickerService ? (
        <Modal
          visible
          transparent
          animationType="fade"
          onRequestClose={() => setOptionPickerService(null)}
        >
          <View style={styles.optionOverlay}>
            <View style={styles.optionCard}>
              <Text style={styles.optionTitle}>{t('booking.chooseOption')}</Text>
              <Text style={styles.optionSubtitle}>{localizedName(optionPickerService, language)}</Text>
              {activeServiceOptions(optionPickerService).map((option) => {
                const selected = cart.some(
                  (item) =>
                    String(item.service.id) === String(optionPickerService.id)
                    && String(item.option?.id) === String(option.id),
                );
                return (
                  <TouchableOpacity
                    key={option.id}
                    style={[styles.optionRow, selected && styles.optionRowActive]}
                    onPress={() => {
                      toggleCartItem(optionPickerService, option);
                      setOptionPickerService(null);
                    }}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.optionName}>{localizedName(option, language)}</Text>
                      <Text style={styles.optionMeta}>
                        {isIndividuallyPriced(optionPickerService)
                          || (getServicePrice(option, currency) == null
                            && optionPickerService.price_is_indicative)
                          ? t('booking.individuallyPriced')
                          : formatMoney(getServicePrice(option, currency), currency)}
                        {' · '}
                        {option.effective_duration_minutes
                          || option.duration_minutes
                          || optionPickerService.duration_minutes}
                        {' min'}
                      </Text>
                    </View>
                    <Ionicons
                      name={selected ? 'checkmark-circle' : 'add-circle-outline'}
                      size={22}
                      color={Colors.light.accent}
                    />
                  </TouchableOpacity>
                );
              })}
              <TouchableOpacity style={styles.optionCancel} onPress={() => setOptionPickerService(null)}>
                <Text style={styles.optionCancelText}>{t('common.back')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAF8FF' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  topNav: {
    flexDirection: 'row', justifyContent: 'space-between',
    position: 'absolute', left: 16, right: 16, zIndex: 10,
  },
  topNavRight: { flexDirection: 'row', gap: 10 },
  navBtn: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.95)',
    justifyContent: 'center', alignItems: 'center', ...Colors.shadows.sm
  },
  scrollContent: { paddingBottom: 120 },
  scrollDesktop: { alignItems: 'center' },
  desktopShell: { width: '100%', maxWidth: '100%' },
  previewBanner: {
    backgroundColor: '#0F172A',
    paddingHorizontal: 16,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    zIndex: 20,
  },
  previewBannerText: { flex: 1, color: '#fff', fontWeight: '700', fontSize: 13 },
  previewBannerClose: { color: '#A78BFA', fontWeight: '800', fontSize: 13 },
  coverImage: { width: '100%', aspectRatio: 3 / 2, backgroundColor: '#B8A3E0', justifyContent: 'center', alignItems: 'center', position: 'relative', overflow: 'hidden' },
  coverImageDesktop: { borderBottomLeftRadius: 0, borderBottomRightRadius: 0 },
  imageGradient: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 120 },
  mainInfoCard: {
    backgroundColor: '#fff', borderTopLeftRadius: 32, borderTopRightRadius: 32,
    marginTop: -32, padding: 24, ...Colors.shadows.sm
  },
  webCard: { borderRadius: 24, marginTop: 16, marginHorizontal: 0, overflow: 'hidden' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 10 },
  logoAvatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#F5F3FF', overflow: 'hidden' },
  logoAvatarFallback: { alignItems: 'center', justifyContent: 'center' },
  logoAvatarLetter: { color: '#4c1d95', fontSize: 22, fontWeight: '900' },
  title: { flex: 1, fontSize: 28, fontWeight: '900', color: Colors.light.text },
  serviceThumb: {
    width: 64, height: 64, borderRadius: 14, backgroundColor: '#F5F3FF',
  },
  serviceThumbDesktop: {
    width: '100%',
    height: 140,
    marginRight: 0,
    marginBottom: 12,
    borderRadius: 14,
  },
  serviceThumbWeb: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: 14,
    backgroundColor: '#F3EEFE',
    overflow: 'hidden',
    marginBottom: 12,
  },
  serviceThumbFill: { width: '100%', height: '100%' },
  serviceItemWeb: {
    flexGrow: 1,
    flexBasis: 280,
    maxWidth: '100%',
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E6E1F0',
    padding: 14,
  },
  galleryImageWeb: {
    width: 168,
    height: 168,
    backgroundColor: '#F3EEFE',
  },
  serviceThumbFallback: { alignItems: 'center', justifyContent: 'center' },
  infoRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 20, gap: 6 },
  infoText: { fontSize: 15, color: Colors.light.textSecondary, flex: 1, fontWeight: '500' },
  actionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 24 },
  actionRowDesktop: { gap: 10 },
  actionBtn: {
    flexGrow: 1,
    flexBasis: 140,
    minHeight: 48,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: Colors.light.accent,
    gap: 8,
  },
  actionBtnDesktop: {
    width: 'auto',
    flexGrow: 0,
    paddingHorizontal: 18,
  },
  actionBtnSecondary: { backgroundColor: '#F5F3FF' },
  actionBtnText: { color: '#fff', fontWeight: '800', fontSize: 13 },
  serviceGrid: {},
  serviceGridDesktop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    padding: 12,
  },
  serviceItemDesktop: {
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 260,
    maxWidth: '100%',
    flexDirection: 'column',
    alignItems: 'stretch',
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    marginBottom: 0,
  },
  bookBtnDesktop: {
    alignSelf: 'stretch',
    marginTop: 12,
    alignItems: 'center',
  },
  descSection: { paddingTop: 24, borderTopWidth: 1, borderTopColor: Colors.light.border },
  promotionBox: { flexDirection: 'row', gap: 12, borderWidth: 1, borderRadius: 16, padding: 16, backgroundColor: '#FAF8FF' },
  promotionContent: { flex: 1 },
  promotionTitle: { color: Colors.light.text, fontSize: 16, fontWeight: '800', marginBottom: 4 },
  promotionText: { color: Colors.light.textSecondary, lineHeight: 20 },
  promotionDate: { color: Colors.light.accent, fontSize: 12, fontWeight: '700', marginTop: 6 },
  sectionTitle: { fontSize: 20, fontWeight: '800', color: Colors.light.text, marginBottom: 16 },
  descText: { fontSize: 15, lineHeight: 24, color: Colors.light.textSecondary },
  gallerySection: { backgroundColor: '#fff', marginTop: 12, paddingVertical: 24, ...Colors.shadows.sm },
  galleryRow: { gap: 12, paddingHorizontal: 24 },
  galleryImage: { width: 168, height: 168, borderRadius: 16, backgroundColor: '#EDE9FE' },
  hoursSection: { backgroundColor: '#fff', marginTop: 12, padding: 24, ...Colors.shadows.sm },
  servicesSection: { backgroundColor: '#fff', marginTop: 12, padding: 24, ...Colors.shadows.sm },
  serviceSearchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 46,
    marginBottom: 16,
  },
  serviceSearchInput: {
    flex: 1,
    minWidth: 0,
    color: Colors.light.text,
    fontSize: 15,
    fontWeight: '600',
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : null),
  },
  serviceCategoryBlock: {
    marginBottom: 18,
    marginTop: 4,
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    position: 'relative',
  },
  serviceCategoryAccent: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 4, zIndex: 1 },
  serviceCategoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 14,
    paddingLeft: 16,
    paddingRight: 12,
    backgroundColor: '#F1F5F9',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  serviceCategoryDot: { width: 12, height: 12, borderRadius: 6 },
  serviceCategoryTitle: {
    flex: 1, minWidth: 0, fontSize: 13, fontWeight: '800', color: '#0F172A',
    letterSpacing: 0.5, textTransform: 'uppercase',
  },
  serviceCategoryCountPill: {
    minWidth: 26, height: 26, paddingHorizontal: 8, borderRadius: 999,
    backgroundColor: '#E2E8F0', alignItems: 'center', justifyContent: 'center',
  },
  serviceCategoryCount: { fontSize: 12, fontWeight: '800', color: '#475569' },
  emptyServices: { alignItems: 'center', paddingVertical: 40, gap: 10 },
  serviceItem: {
    alignItems: 'stretch',
    gap: 10,
    paddingVertical: 14, paddingHorizontal: 14,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#E5E7EB',
  },
  serviceMain: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  serviceMainDesktop: { flexDirection: 'column' },
  serviceDetails: { flex: 1, minWidth: 0 },
  serviceName: {
    fontSize: 17, fontWeight: '800', color: Colors.light.text, marginBottom: 6,
  },
  serviceDesc: { fontSize: 13, color: Colors.light.textSecondary, marginBottom: 10, lineHeight: 18 },
  serviceMeta: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  servicePrice: { fontSize: 15, fontWeight: '800', color: Colors.light.accent },
  regularPrice: { marginLeft: 7, fontSize: 12, color: '#94A3B8', textDecorationLine: 'line-through' },
  dot: { width: 4, height: 4, borderRadius: 2, backgroundColor: '#D1D5DB', marginHorizontal: 8 },
  serviceDuration: { fontSize: 14, color: Colors.light.textSecondary, fontWeight: '500' },
  indicativeNote: {
    marginTop: 6, fontSize: 12, lineHeight: 16, color: '#64748B', fontWeight: '600', fontStyle: 'italic',
  },
  optionOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  optionCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 18,
    width: '100%',
    maxWidth: 440,
    ...Colors.shadows.sm,
  },
  optionTitle: { fontSize: 18, fontWeight: '800', color: Colors.light.text },
  optionSubtitle: { marginTop: 4, marginBottom: 14, color: '#64748B', fontWeight: '600' },
  optionRow: {
    flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, paddingHorizontal: 12,
    borderRadius: 14, backgroundColor: '#F8FAFC', marginBottom: 8, borderWidth: 1, borderColor: '#E2E8F0',
  },
  optionRowActive: { backgroundColor: '#F5F3FF', borderColor: Colors.light.accent },
  optionName: { fontSize: 15, fontWeight: '800', color: Colors.light.text },
  optionMeta: { marginTop: 3, fontSize: 13, color: '#64748B', fontWeight: '600' },
  optionCancel: { alignItems: 'center', paddingTop: 8 },
  optionCancelText: { color: '#64748B', fontWeight: '800' },
  reportProfile: { marginLeft: 'auto', minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 },
  reportProfileText: { color: '#6D28D9', fontWeight: '800' },
  photoOverlay: {
    flex: 1, backgroundColor: 'rgba(15,23,42,0.92)', justifyContent: 'center', alignItems: 'center', padding: 16,
  },
  photoFull: { width: '100%', height: '70%' },
  photoClose: { position: 'absolute', top: 24, right: 16, minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 },
  photoCloseText: { color: '#fff', fontWeight: '800' },
  photoReport: {
    marginTop: 16, minHeight: 44, paddingHorizontal: 18, borderRadius: 20,
    backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center',
  },
  photoReportText: { color: '#6D28D9', fontWeight: '800' },
  bookBtn: {
    alignSelf: 'flex-end',
    marginTop: 8,
    marginRight: 4,
    marginBottom: 4,
    minHeight: 44,
    justifyContent: 'center',
    backgroundColor: '#F5F3FF', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20,
    borderWidth: 1, borderColor: '#EDE9FE',
  },
  bookBtnText: { color: Colors.light.accent, fontWeight: '800', fontSize: 14 },
  serviceItemActive: { backgroundColor: '#F5F3FF', borderRadius: 12 },
  bookBtnActive: { backgroundColor: Colors.light.accent, borderColor: Colors.light.accent },
  reviewsSection: { backgroundColor: '#fff', marginTop: 12, padding: 24, ...Colors.shadows.sm },
  reviewForm: { padding: 16, borderRadius: 16, backgroundColor: '#FAF8FF', marginBottom: 20 },
  starsRow: { flexDirection: 'row', gap: 6, marginBottom: 12 },
  reviewInput: { minHeight: 80, borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 12, backgroundColor: '#fff', padding: 12, textAlignVertical: 'top' },
  reviewButton: { marginTop: 12, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.light.accent },
  reviewButtonText: { color: '#fff', fontWeight: '800' },
  reviewFormTitle: { fontSize: 14, fontWeight: '800', color: Colors.light.text, marginBottom: 8 },
  cancelEdit: { textAlign: 'center', color: '#DC2626', fontWeight: '700', marginTop: 10 },
  editReviewBtn: { marginTop: 8, alignSelf: 'flex-start' },
  editReviewText: { color: Colors.light.accent, fontWeight: '800', fontSize: 13 },
  reviewItem: { paddingVertical: 16, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#E5E7EB' },
  reviewHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  reviewAuthor: { flex: 1, color: Colors.light.text, fontWeight: '800' },
  reviewText: { color: Colors.light.textSecondary, lineHeight: 21, marginTop: 8 },
  cartDock: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 24,
    zIndex: 20,
  },
  cartDockDesktop: {
    left: 0,
    right: 0,
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  // child width on desktop
  cartBarDesktopWidth: { width: '100%', maxWidth: 480 },
  cartBar: {
    backgroundColor: Colors.light.accent,
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    ...Colors.shadows.sm,
  },
  cartBarLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  cartBadge: {
    minWidth: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  cartBadgeText: { color: '#fff', fontWeight: '900', fontSize: 13 },
  cartBarText: { color: '#fff', fontWeight: '800', fontSize: 15, flexShrink: 1 },
  cartPanel: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...Colors.shadows.sm,
    maxHeight: 360,
  },
  cartPanelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  cartPanelTitle: { fontSize: 17, fontWeight: '900', color: Colors.light.text },
  cartPanelList: { maxHeight: 220 },
  cartPanelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E5E7EB',
  },
  cartPanelName: { fontSize: 14, fontWeight: '800', color: Colors.light.text },
  cartPanelMeta: { marginTop: 2, fontSize: 12, fontWeight: '600', color: '#64748B' },
  cartCheckoutBtn: {
    marginTop: 12,
    backgroundColor: Colors.light.accent,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  backBtn: { marginTop: 20, backgroundColor: Colors.light.accent, paddingVertical: 12, paddingHorizontal: 24, borderRadius: 12 },
  backBtnText: { color: '#fff', fontWeight: '700' },
  errorText: { fontSize: 18, color: Colors.light.textSecondary, marginTop: 16, fontWeight: '600' }
});