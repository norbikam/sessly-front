import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Calendar, LocaleConfig } from 'react-native-calendars';
import Colors from '../../constants/Colors';
import { getAvailability } from '../../api/appointments';
import { useLocale } from '../../contexts/LocaleContext';
import type { Service, Business } from '../../types/api';
import { formatServicePrice, isIndividuallyPriced, PRICE_ON_REQUEST, serviceHasListedPrice } from '../../utils/currency';
import { formatApiError } from '../../api/errors';
import { localizedName } from '../../utils/localized';
import { serviceAccusative } from '../../utils/plural';
import { isCurrentAvailabilityRequest, parseSlotTimes } from '../../utils/slots';
import { warsawDateIso } from '../../utils/warsawTime';

// Konfiguracja języka polskiego dla kalendarza
LocaleConfig.locales['pl'] = {
  monthNames: ['Styczeń','Luty','Marzec','Kwiecień','Maj','Czerwiec','Lipiec','Sierpień','Wrzesień','Październik','Listopad','Grudzień'],
  monthNamesShort: ['Sty','Lut','Mar','Kwi','Maj','Cze','Lip','Sie','Wrz','Paź','Lis','Gru'],
  dayNames: ['Niedziela','Poniedziałek','Wtorek','Środa','Czwartek','Piątek','Sobota'],
  dayNamesShort: ['Nie','Pon','Wt','Śr','Czw','Pt','Sob'],
  today: 'Dzisiaj'
};
LocaleConfig.defaultLocale = 'pl';

type CartSummaryItem = {
  service: Service;
  optionName?: string | null;
  durationMinutes?: number | null;
  priceLabel?: string | null;
};

interface BookingModalProps {
  visible: boolean;
  onClose: () => void;
  service: Service;
  serviceIds?: string[];
  serviceOptionIds?: Array<string | null>;
  cartItems?: CartSummaryItem[];
  business: Business;
  onConfirm: (date: string, time: string, staffId?: string) => void;
  submitting?: boolean;
  cancellationNote?: string | null;
}

const BookingModal: React.FC<BookingModalProps> = ({
  visible,
  onClose,
  service,
  serviceIds,
  serviceOptionIds,
  cartItems,
  business,
  onConfirm,
  submitting = false,
  cancellationNote,
}) => {
  const { currency, language, t } = useLocale();
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);
  const [slotsError, setSlotsError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const requestRef = useRef(0);
  const [selectedStaffId, setSelectedStaffId] = useState<string | undefined>();
  const multiItems = cartItems && cartItems.length > 1 ? cartItems : null;
  const totalMinutes = (cartItems || []).reduce(
    (sum, item) => sum + (item.durationMinutes || item.service.duration_minutes || 0),
    0,
  );

  // Zresetuj stan przy otwarciu
  useEffect(() => {
    if (visible) {
      void Promise.resolve().then(() => {
        setSelectedDate(null);
        setSelectedTime(null);
        setAvailableSlots([]);
        setSelectedStaffId(undefined);
      });
    }
  }, [visible]);

  const fetchAvailability = useCallback(async (date: string, staffId?: string) => {
    const requestId = requestRef.current + 1;
    requestRef.current = requestId;
    setLoading(true);
    setSlotsError(null);
    setAvailableSlots([]);
    try {
      const availability = await getAvailability(
        business.slug!,
        serviceIds?.length ? serviceIds : String(service.id),
        date,
        staffId,
        serviceOptionIds,
      );
      if (!isCurrentAvailabilityRequest(requestId, requestRef.current)) return;
      setAvailableSlots(parseSlotTimes(availability.slots));
    } catch (error: unknown) {
      if (!isCurrentAvailabilityRequest(requestId, requestRef.current)) return;
      setSlotsError(formatApiError(error, 'Nie udało się sprawdzić wolnych godzin.'));
      setAvailableSlots([]);
    } finally {
      if (isCurrentAvailabilityRequest(requestId, requestRef.current)) setLoading(false);
    }
  }, [business.slug, service.id, serviceIds, serviceOptionIds]);

  useEffect(() => {
    if (selectedDate && business.slug) {
      void fetchAvailability(selectedDate, selectedStaffId);
    }
  }, [business.slug, fetchAvailability, selectedDate, selectedStaffId]);

  const handleConfirm = () => {
    if (submitting || !selectedDate || !selectedTime) return;
    onConfirm(selectedDate, selectedTime, selectedStaffId);
  };

  const handleClose = () => {
    setSelectedDate(null);
    setSelectedTime(null);
    setAvailableSlots([]);
    onClose();
  };

  // Ustawienie dzisiejszej daty, żeby zablokować kalendarz przed dzisiejszym dniem
  const today = warsawDateIso();

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={handleClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <Ionicons name="calendar" size={24} color={Colors.accent} />
              <Text style={styles.title}>{t('booking.pickDateTitle', 'Wybierz termin')}</Text>
            </View>
            <TouchableOpacity onPress={handleClose} style={styles.closeButton} disabled={submitting} hitSlop={8}>
              <Ionicons name="close" size={24} color="#666" />
            </TouchableOpacity>
          </View>

          {/* Service / cart summary */}
          <View style={styles.serviceInfo}>
            {multiItems ? (
              <>
                <Text style={styles.serviceName}>
                  {t('business.bookServices', undefined, {
                    count: multiItems.length,
                    label: serviceAccusative(multiItems.length, language),
                    minutes: totalMinutes || service.duration_minutes,
                  })}
                </Text>
                {multiItems.map((item, index) => (
                  <View key={`${item.service.id}-${index}`} style={styles.cartSummaryRow}>
                    <Text style={styles.cartSummaryName} numberOfLines={1}>
                      {localizedName(item.service, language)}
                      {item.optionName ? ` · ${item.optionName}` : ''}
                    </Text>
                    <Text style={styles.cartSummaryMeta}>
                      {item.durationMinutes || item.service.duration_minutes || 0} min
                      {item.priceLabel ? ` · ${item.priceLabel}` : ''}
                    </Text>
                  </View>
                ))}
              </>
            ) : (
              <>
                <Text style={styles.serviceName}>{localizedName(service, language)}</Text>
                <View style={styles.serviceMeta}>
                  <View style={styles.metaItem}>
                    <Ionicons name="time-outline" size={16} color="#666" />
                    <Text style={styles.metaText}>
                      {service.duration_minutes} min
                    </Text>
                  </View>
                  <View style={styles.metaItem}>
                    <Ionicons name="cash-outline" size={16} color="#666" />
                    <Text style={styles.metaText}>
                      {formatServicePrice(service, currency, {
                        individuallyPricedLabel: t('booking.individuallyPriced'),
                      })}
                      {service.price_is_indicative && !isIndividuallyPriced(service) ? '*' : ''}
                    </Text>
                  </View>
                </View>
                {!serviceHasListedPrice(service, currency) ? (
                  <Text style={styles.indicativeNote}>{t('booking.priceOnRequest', PRICE_ON_REQUEST)}</Text>
                ) : isIndividuallyPriced(service) ? (
                  <Text style={styles.indicativeNote}>{t('booking.individuallyPricedNote')}</Text>
                ) : service.price_is_indicative ? (
                  <Text style={styles.indicativeNote}>{t('booking.indicativePriceNote')}</Text>
                ) : null}
              </>
            )}
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={true}>
            {business.staff_members?.length ? (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>{t('booking.pickStaff')}</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.staffList}>
                  <TouchableOpacity
                    style={[styles.staffChip, !selectedStaffId && styles.staffChipActive]}
                    onPress={() => { setSelectedStaffId(undefined); setSelectedTime(null); }}
                  >
                    <Ionicons name="people-outline" size={20} color={!selectedStaffId ? '#fff' : Colors.accent} />
                    <Text style={[styles.staffText, !selectedStaffId && styles.staffTextActive]}>{t('booking.anyStaff')}</Text>
                  </TouchableOpacity>
                  {business.staff_members.map((staff) => (
                    <TouchableOpacity
                      key={staff.id}
                      style={[styles.staffChip, selectedStaffId === staff.id && styles.staffChipActive]}
                      onPress={() => { setSelectedStaffId(staff.id); setSelectedTime(null); }}
                    >
                      <Ionicons name="person-outline" size={20} color={selectedStaffId === staff.id ? '#fff' : Colors.accent} />
                      <Text style={[styles.staffText, selectedStaffId === staff.id && styles.staffTextActive]}>
                        {staff.first_name || staff.username}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            ) : null}
            {/* Kalendarz */}
            <View style={styles.calendarSection}>
              <Text style={styles.sectionTitle}>{business.staff_members?.length ? '2' : '1'}. Wybierz dzień</Text>
              
              <View style={styles.calendarWrapper}>
                <Calendar
                  current={selectedDate || today}
                  minDate={today}
                  onDayPress={(day: any) => {
                    setLoading(true);
                    setAvailableSlots([]);
                    setSelectedDate(day.dateString);
                    setSelectedTime(null);
                  }}
                  markedDates={{
                    [selectedDate || '']: { selected: true, selectedColor: Colors.accent },
                  }}
                  theme={{
                    backgroundColor: '#ffffff',
                    calendarBackground: '#ffffff',
                    textSectionTitleColor: '#b6c1cd',
                    selectedDayBackgroundColor: Colors.accent,
                    selectedDayTextColor: '#ffffff',
                    todayTextColor: Colors.accent,
                    dayTextColor: '#2d4150',
                    textDisabledColor: '#d9e1e8',
                    arrowColor: Colors.accent,
                    monthTextColor: Colors.accent,
                    textDayFontWeight: '500',
                    textMonthFontWeight: 'bold',
                    textDayHeaderFontWeight: '500',
                    textDayFontSize: 14,
                    textMonthFontSize: 16,
                    textDayHeaderFontSize: 13
                  }}
                />
              </View>
            </View>

            {/* Time Slots */}
            {selectedDate && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>
                  {business.staff_members?.length ? '3' : '2'}. Wybierz godzinę
                </Text>
                
                {loading ? (
                  <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={Colors.accent} />
                    <Text style={styles.loadingText}>{t('booking.searchingSlots', 'Szukanie wolnych terminów...')}</Text>
                  </View>
                ) : slotsError ? (
                  <View style={styles.emptyState}>
                    <Ionicons name="cloud-offline-outline" size={48} color="#DC2626" />
                    <Text style={styles.emptyText}>{slotsError}</Text>
                    <TouchableOpacity
                      style={styles.retryButton}
                      onPress={() => selectedDate && void fetchAvailability(selectedDate, selectedStaffId)}
                    >
                      <Text style={styles.retryText}>{t('common.retry', 'Spróbuj ponownie')}</Text>
                    </TouchableOpacity>
                  </View>
                ) : availableSlots.length > 0 ? (
                  <View style={styles.slotsGrid}>
                    {availableSlots.map((slot, idx) => {
                      const isSelected = selectedTime === slot;
                      return (
                        <TouchableOpacity
                          key={`time-${idx}-${slot}`}
                          style={[
                            styles.slotButton,
                            isSelected && styles.slotButtonSelected,
                          ]}
                          onPress={() => setSelectedTime(slot)}
                        >
                          <Ionicons
                            name="time-outline"
                            size={18}
                            color={isSelected ? '#fff' : Colors.accent}
                          />
                          <Text
                            style={[
                              styles.slotText,
                              isSelected && styles.slotTextSelected,
                            ]}
                          >
                            {slot}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                ) : (
                  <View style={styles.emptyState}>
                    <Ionicons name="calendar-outline" size={48} color="#ccc" />
                    <Text style={styles.emptyText}>Brak wolnych miejsc w tym dniu</Text>
                    <Text style={styles.emptySubtext}>Wybierz inną datę z kalendarza</Text>
                  </View>
                )}
              </View>
            )}
            {cancellationNote ? <Text style={styles.policyNote}>{cancellationNote}</Text> : null}
            <View style={{height: 40}} />
          </ScrollView>

          {/* Footer */}
          <View style={styles.footer}>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={handleClose}
              disabled={submitting}
            >
              <Text style={styles.cancelButtonText}>{t('common.cancel')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.confirmButton,
                (!selectedDate || !selectedTime || submitting) && styles.confirmButtonDisabled,
              ]}
              onPress={handleConfirm}
              disabled={!selectedDate || !selectedTime || submitting}
            >
              {submitting ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Ionicons name="checkmark" size={20} color="#fff" />
              )}
              <Text style={styles.confirmButtonText}>
                {submitting ? t('booking.sending', 'Wysyłanie...') : t('booking.confirm')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: Platform.OS === 'web' ? 'center' : 'flex-end',
    alignItems: Platform.OS === 'web' ? 'center' : undefined,
    padding: Platform.OS === 'web' ? 24 : 0,
  },
  modalContainer: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    height: '90%',
    ...Platform.select({
      web: {
        maxWidth: 560,
        width: '100%',
        maxHeight: 720,
        minHeight: 520,
        borderRadius: 24,
        overflow: 'hidden',
      },
    }),
  },
  cartSummaryRow: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#E5E7EB',
  },
  cartSummaryName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1F2937',
  },
  cartSummaryMeta: {
    marginTop: 2,
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#333',
    marginLeft: 12,
  },
  closeButton: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  serviceInfo: {
    padding: 16,
    backgroundColor: '#FFF5F0',
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  serviceName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  serviceMeta: {
    flexDirection: 'row',
    gap: 16,
  },
  indicativeNote: {
    marginTop: 8,
    fontSize: 12,
    lineHeight: 16,
    color: '#64748B',
    fontWeight: '600',
    fontStyle: 'italic',
  },
  staffList: { gap: 10, paddingVertical: 4 },
  staffChip: { minWidth: 112, minHeight: 64, paddingHorizontal: 13, borderRadius: 14, borderWidth: 1, borderColor: '#DDD6FE', alignItems: 'center', justifyContent: 'center', backgroundColor: '#FAF5FF' },
  staffChipActive: { backgroundColor: Colors.accent, borderColor: Colors.accent },
  staffText: { color: Colors.accent, fontSize: 12, fontWeight: '700', marginTop: 5 },
  staffTextActive: { color: '#fff' },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 14,
    color: '#666',
  },
  content: {
    flex: 1,
  },
  calendarSection: {
    padding: 16,
    paddingBottom: 0,
  },
  calendarWrapper: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 12,
    overflow: 'hidden',
    marginTop: 8,
  },
  section: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
    marginBottom: 8,
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#666',
  },
  slotsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  slotButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: Colors.accent,
    backgroundColor: '#fff',
    minWidth: 100,
  },
  slotButtonSelected: {
    backgroundColor: Colors.accent,
    borderColor: Colors.accent,
  },
  slotText: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.accent,
  },
  slotTextSelected: {
    color: '#fff',
  },
  emptyState: {
    padding: 30,
    alignItems: 'center',
    backgroundColor: '#F9F9F9',
    borderRadius: 12,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginTop: 12,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  retryButton: {
    marginTop: 12,
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: '#F5F3FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryText: { color: Colors.accent, fontWeight: '800' },
  policyNote: {
    marginHorizontal: 16,
    marginTop: 4,
    fontSize: 13,
    lineHeight: 18,
    color: '#64748B',
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#E0E0E0',
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
  },
  confirmButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 8,
    backgroundColor: Colors.accent,
  },
  confirmButtonDisabled: {
    backgroundColor: '#ccc',
  },
  confirmButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
});

export default BookingModal;