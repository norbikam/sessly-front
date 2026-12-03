import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Platform,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { useResponsive } from '../../hooks/useResponsive';
import {
  getUserAppointments,
  cancelAppointment,
  rescheduleAppointment,
  acceptAppointmentProposal,
  declineAppointmentProposal,
} from '../../api/appointments';
import { payAppointmentDeposit } from '../../api/payments';
import { Appointment } from '../../types/api';
import Colors from '../../constants/Colors';
import AppointmentCard from '../../components/appointments/AppointmentCard';
import RescheduleModal from '../../components/appointments/RescheduleModal';
import * as Linking from 'expo-linking';
import { Seo } from '../../components/Seo';
import { formatApiError } from '../../api/errors';
import { confirm, notify } from '../../utils/notify';
import { optionIdsFromAppointment, staffIdFromAppointment } from '../../utils/appointmentRules';
import { pluralForm } from '../../utils/plural';

type FilterType = 'all' | 'upcoming' | 'past' | 'cancelled';

const FILTERS: { value: FilterType; label: string; icon: string }[] = [
  { value: 'all', label: 'Wszystkie', icon: 'list' },
  { value: 'upcoming', label: 'Nadchodzące', icon: 'calendar' },
  { value: 'past', label: 'Przeszłe', icon: 'time' },
  { value: 'cancelled', label: 'Anulowane', icon: 'close-circle' },
];

export default function AppointmentsScreen() {
  const router = useRouter();
  const { isDesktopUp: isDesktop } = useResponsive();
  const { isLoggedIn } = useAuth();
  const { payment: paymentParam } = useLocalSearchParams<{ payment?: string }>();

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<FilterType>('all');
  const [error, setError] = useState<string | null>(null);
  const [rescheduleTarget, setRescheduleTarget] = useState<Appointment | null>(null);
  const [rescheduleSubmitting, setRescheduleSubmitting] = useState(false);
  const [actionId, setActionId] = useState<string | null>(null);

  const fetchAppointments = useCallback(async () => {
    if (!isLoggedIn) {
      setLoading(false);
      return;
    }

    try {
      const data = await getUserAppointments();
      setAppointments(data);
      setError(null);
    } catch {
      setError('Nie udało się załadować wizyt');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isLoggedIn]);

  useEffect(() => {
    void Promise.resolve().then(fetchAppointments);
  }, [fetchAppointments]);

  useEffect(() => {
    if (!paymentParam) return;
    // Odświeżenie listy po powrocie z płatności.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchAppointments();
    if (paymentParam === 'success') {
      notify('Płatność', 'Dziękujemy — status zaliczki odświeżymy po potwierdzeniu Stripe.');
    } else if (paymentParam === 'cancel') {
      notify('Płatność', 'Płatność została anulowana.');
    }
    router.replace('/(tabs)/appointments');
  }, [paymentParam, fetchAppointments, router]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchAppointments();
  };

  const runLocked = async (id: string, work: () => Promise<void>) => {
    if (actionId) return;
    setActionId(id);
    try {
      await work();
    } finally {
      setActionId(null);
    }
  };

  const handleCancelAppointment = (appointmentId: string | number) => {
    const id = String(appointmentId);
    if (actionId) return;
    void (async () => {
      const accepted = await confirm({
        title: 'Anuluj wizytę',
        message: 'Czy na pewno chcesz anulować tę wizytę?',
        confirmText: 'Tak, anuluj',
        cancelText: 'Nie',
        destructive: true,
      });
      if (!accepted) return;
      await runLocked(id, async () => {
        try {
          await cancelAppointment(id);
          fetchAppointments();
          notify('Sukces', 'Wizyta została anulowana');
        } catch (error: unknown) {
          notify('Błąd', formatApiError(error, 'Nie udało się anulować wizyty'));
        }
      });
    })();
  };

  const handleRescheduleConfirm = async (date: string, time: string) => {
    if (!rescheduleTarget || rescheduleSubmitting) return;
    setRescheduleSubmitting(true);
    try {
      await rescheduleAppointment(String(rescheduleTarget.id), {
        date,
        start_time: time,
        staff_id: staffIdFromAppointment(rescheduleTarget) || null,
        service_option_ids: optionIdsFromAppointment(rescheduleTarget),
      });
      setRescheduleTarget(null);
      fetchAppointments();
      notify('Gotowe', 'Termin zmieniony. Salon musi ponownie potwierdzić wizytę.');
    } catch (error: unknown) {
      notify('Błąd', formatApiError(error, 'Nie udało się zmienić terminu'));
    } finally {
      setRescheduleSubmitting(false);
    }
  };

  const handleAcceptProposal = async (appointment: Appointment) => {
    await runLocked(String(appointment.id), async () => {
      try {
        await acceptAppointmentProposal(String(appointment.id));
        fetchAppointments();
        notify('Gotowe', 'Zaakceptowano nowy termin — wizyta jest potwierdzona.');
      } catch (error: unknown) {
        notify('Błąd', formatApiError(error, 'Nie udało się zaakceptować propozycji'));
      }
    });
  };

  const handleDeclineProposal = async (appointment: Appointment) => {
    if (actionId) return;
    const accepted = await confirm({
      title: 'Odrzuć propozycję',
      message: 'Odrzucić propozycję salonu i wrócić do pierwotnego terminu?',
      confirmText: 'Odrzuć',
      destructive: true,
    });
    if (!accepted) return;
    await runLocked(String(appointment.id), async () => {
      try {
        await declineAppointmentProposal(String(appointment.id));
        fetchAppointments();
        notify('Gotowe', 'Propozycja odrzucona. Salon zobaczy ponownie oryginalny termin.');
      } catch (error: unknown) {
        notify('Błąd', formatApiError(error, 'Nie udało się odrzucić propozycji'));
      }
    });
  };

  const handlePayDeposit = async (appointment: Appointment) => {
    await runLocked(`pay-${appointment.id}`, async () => {
      try {
        const payment = await payAppointmentDeposit(String(appointment.id));
        if (payment.checkout_url) {
          const { isAllowedCheckoutUrl } = await import('../../utils/safeUrl');
          if (!isAllowedCheckoutUrl(payment.checkout_url)) {
            notify('Błąd', 'Niebezpieczny adres płatności — przerwano.');
            return;
          }
          await Linking.openURL(payment.checkout_url);
        } else if (payment.status === 'paid') {
          notify('Gotowe', 'Zaliczka została opłacona.');
        }
        fetchAppointments();
      } catch (error: unknown) {
        notify('Błąd', formatApiError(error, 'Nie udało się rozpocząć płatności'));
      }
    });
  };

  const handleBusinessPress = (businessSlug: string) => {
    router.push({
      pathname: '/business/[id]',
      params: { id: businessSlug },
    });
  };

  const filteredAppointments = useMemo(() => {
    const now = new Date();

    switch (filter) {
      case 'upcoming':
        return appointments.filter((apt) => {
          if (!apt.start || !apt.status) return false;
          const startDate = new Date(apt.start);
          return startDate > now && apt.status !== 'cancelled';
        });
      case 'past':
        return appointments.filter((apt) => {
          if (!apt.start || !apt.status) return false;
          const startDate = new Date(apt.start);
          return startDate <= now && apt.status !== 'cancelled';
        });
      case 'cancelled':
        return appointments.filter((apt) => apt.status === 'cancelled');
      default:
        return appointments;
    }
  }, [appointments, filter]);

  if (!isLoggedIn) {
    return (
      <View style={styles.centerContainer}>
        <Seo title="Wizyty" description="Twoje wizyty w Sessly." path="/appointments" noindex />
        <Ionicons name="log-in-outline" size={64} color={Colors.accent} />
        <Text style={styles.emptyText}>Zaloguj się, aby zobaczyć wizyty</Text>
        <TouchableOpacity
          style={styles.loginButton}
          onPress={() => router.push('/(auth)/login')}
        >
          <Text style={styles.loginButtonText}>Zaloguj się</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={Colors.accent} />
        <Text style={styles.loadingText}>Ładowanie wizyt...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.centerContainer}>
        <Ionicons name="alert-circle-outline" size={64} color="#e74c3c" />
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity onPress={fetchAppointments} style={styles.retryButton}>
          <Ionicons name="refresh" size={20} color="#fff" />
          <Text style={styles.retryText}>Spróbuj ponownie</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const renderEmpty = () => {
    const emptyMessages: Record<FilterType, { icon: string; text: string; subtext: string }> = {
      all: {
        icon: 'calendar-outline',
        text: 'Brak wizyt',
        subtext: 'Zarezerwuj swoją pierwszą wizytę',
      },
      upcoming: {
        icon: 'calendar-outline',
        text: 'Brak nadchodzących wizyt',
        subtext: 'Zarezerwuj nową wizytę',
      },
      past: {
        icon: 'time-outline',
        text: 'Brak przeszłych wizyt',
        subtext: 'Twoje zakończone wizyty pojawią się tutaj',
      },
      cancelled: {
        icon: 'close-circle-outline',
        text: 'Brak anulowanych wizyt',
        subtext: 'To dobrze! Nie anulowałeś żadnych wizyt',
      },
    };

    const message = emptyMessages[filter];

    return (
      <View style={styles.emptyContainer}>
        <View style={styles.emptyIconContainer}>
          <Ionicons name={message.icon as any} size={60} color="#ddd" />
        </View>
        <Text style={styles.emptyText}>{message.text}</Text>
        <Text style={styles.emptySubtext}>{message.subtext}</Text>
        
        {(filter === 'all' || filter === 'upcoming') && (
          <TouchableOpacity
            style={styles.exploreButton}
            onPress={() => router.push('/(tabs)' as any)}
          >
            <Ionicons name="search" size={20} color="#fff" />
            <Text style={styles.exploreButtonText}>Przeglądaj firmy</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <Seo title="Wizyty" description="Twoje wizyty w Sessly." path="/appointments" noindex />
      <View style={[styles.shell, isDesktop && styles.shellDesktop]}>
        <View style={[styles.header, isDesktop && styles.headerDesktop]}>
          <Text style={styles.headerTitle}>Twoje wizyty</Text>
          <Text style={styles.headerSubtitle}>
            {filteredAppointments.length}{' '}
            {pluralForm(filteredAppointments.length, { one: 'wizyta', few: 'wizyty', many: 'wizyt' })}
          </Text>
        </View>

        <View style={styles.filtersContainer}>
          {FILTERS.map((f) => {
            const active = filter === f.value;
            return (
              <TouchableOpacity
                key={f.value}
                style={[styles.filterChip, active && styles.filterChipActive]}
                onPress={() => setFilter(f.value)}
                accessibilityState={{ selected: active }}
              >
                <Ionicons
                  name={f.icon as any}
                  size={16}
                  color={active ? '#fff' : '#5B21B6'}
                />
                <Text
                  style={[styles.filterText, active && styles.filterTextActive]}
                  numberOfLines={1}
                >
                  {f.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <FlatList
          data={filteredAppointments}
          renderItem={({ item }) => (
            <AppointmentCard
              appointment={item}
              onCancel={handleCancelAppointment}
              onReschedule={setRescheduleTarget}
              onAcceptProposal={handleAcceptProposal}
              onDeclineProposal={handleDeclineProposal}
              onPayDeposit={handlePayDeposit}
              onBusinessPress={handleBusinessPress}
            />
          )}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={[
            styles.list,
            filteredAppointments.length === 0 && styles.listEmpty,
          ]}
          ListEmptyComponent={renderEmpty}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={Colors.accent}
            />
          }
          showsVerticalScrollIndicator={true}
        />
      </View>

      <RescheduleModal
        visible={Boolean(rescheduleTarget)}
        appointment={rescheduleTarget}
        submitting={rescheduleSubmitting}
        onClose={() => {
          if (!rescheduleSubmitting) setRescheduleTarget(null);
        }}
        onConfirm={handleRescheduleConfirm}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  shell: {
    flex: 1,
    width: '100%',
  },
  shellDesktop: {
    maxWidth: 960,
    alignSelf: 'center',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
  errorText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#e74c3c',
    marginTop: 16,
    textAlign: 'center',
  },
  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.accent,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 20,
    gap: 8,
  },
  retryText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  loginButton: {
    backgroundColor: Colors.accent,
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 24,
  },
  loginButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  header: {
    backgroundColor: '#fff',
    padding: 20,
    paddingTop: Platform.OS === 'web' ? 50 : 60,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  headerDesktop: {
    paddingTop: 40,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#333',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#666',
  },
  filtersContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F5F3FF',
    borderWidth: 1,
    borderColor: '#DDD6FE',
    gap: 6,
  },
  filterChipActive: {
    backgroundColor: '#7C3AED',
    borderColor: '#7C3AED',
  },
  filterText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#5B21B6',
  },
  filterTextActive: {
    color: '#FFFFFF',
  },
  list: {
    padding: 16,
  },
  listEmpty: {
    flexGrow: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyIconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#FFF5F0',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#333',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 15,
    color: '#666',
    textAlign: 'center',
    marginBottom: 24,
  },
  exploreButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.accent,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 8,
  },
  exploreButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
});