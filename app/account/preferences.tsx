import React, { useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { goBackToApp } from '../../utils/navigation';

import Colors from '../../constants/Colors';
import AppSwitch from '../../components/ui/AppSwitch';
import { useAuth } from '../../contexts/AuthContext';
import { useLocale } from '../../contexts/LocaleContext';
import { updateCurrentUser } from '../../api/auth';
import { customerPromoConsents } from '../../api/compliance';
import { formatApiError } from '../../api/errors';
import { notify } from '../../utils/notify';
import { PROMO_HINT, PROMO_WITHDRAW_HINT } from '../../constants/legalUi';
import { ConsentLabel } from '../../components/legal/ConsentLabel';
import { AppLanguage } from '../../i18n/translations';
import { AppCurrency } from '../../utils/currency';
import { pageFill } from '@/constants/webPaper';

const LANGUAGES: AppLanguage[] = ['pl', 'en', 'de'];
const CURRENCIES: AppCurrency[] = ['PLN', 'EUR'];

export default function PreferencesScreen() {
  const router = useRouter();
  const { user, updateUser } = useAuth();
  const { language, currency, setPreferences, t } = useLocale();
  const [draftLanguage, setDraftLanguage] = useState<AppLanguage>(language);
  const [draftCurrency, setDraftCurrency] = useState<AppCurrency>(currency);
  const [emailReminders, setEmailReminders] = useState(user?.notify_email_reminders !== false);
  const [pushReminders, setPushReminders] = useState(user?.notify_push_reminders !== false);
  const [promoPush, setPromoPush] = useState(user?.notify_promotions_push === true);
  const [promoEmail, setPromoEmail] = useState(user?.notify_promotions_email === true);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    try {
      setSaving(true);
      await setPreferences({ language: draftLanguage, currency: draftCurrency });
      const updated = await updateCurrentUser({
        preferred_language: draftLanguage,
        preferred_currency: draftCurrency,
        notify_email_reminders: emailReminders,
        notify_push_reminders: pushReminders,
        ...customerPromoConsents({ push: promoPush, email: promoEmail }),
      } as any);
      if (updated) updateUser(updated);
      goBackToApp(router, '/(tabs)/account');
    } catch (error) {
      notify('Nie zapisano', formatApiError(error, 'Nie udało się zapisać ustawień.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => goBackToApp(router, '/(tabs)/account')} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={Colors.light.text} />
        </TouchableOpacity>
        <Text style={styles.title}>{t('account.preferences')}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.subtitle}>{t('account.preferencesSubtitle')}</Text>

        <Text style={styles.label}>{t('account.language')}</Text>
        <View style={styles.group}>
          {LANGUAGES.map((code) => {
            const active = draftLanguage === code;
            return (
              <TouchableOpacity
                key={code}
                style={[styles.option, active && styles.optionActive]}
                onPress={() => setDraftLanguage(code)}
              >
                <Text style={[styles.optionText, active && styles.optionTextActive]}>
                  {t(`account.language.${code}`)}
                </Text>
                {active ? (
                  <Ionicons name="checkmark-circle" size={20} color={Colors.light.accent} />
                ) : null}
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={styles.label}>{t('account.currency')}</Text>
        <View style={styles.group}>
          {CURRENCIES.map((code) => {
            const active = draftCurrency === code;
            return (
              <TouchableOpacity
                key={code}
                style={[styles.option, active && styles.optionActive]}
                onPress={() => setDraftCurrency(code)}
              >
                <Text style={[styles.optionText, active && styles.optionTextActive]}>{code}</Text>
                {active ? (
                  <Ionicons name="checkmark-circle" size={20} color={Colors.light.accent} />
                ) : null}
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={styles.label}>Powiadomienia</Text>
        <View style={styles.group}>
          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>Przypomnienia o wizytach (e-mail)</Text>
            <AppSwitch value={emailReminders} onValueChange={setEmailReminders} trackColor={{ false: '#E5E5EA', true: '#6d28d9' }} accessibilityLabel="Przypomnienia o wizytach, e-mail" />
          </View>
          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>Przypomnienia o wizytach (push)</Text>
            <AppSwitch value={pushReminders} onValueChange={setPushReminders} trackColor={{ false: '#E5E5EA', true: '#6d28d9' }} accessibilityLabel="Przypomnienia o wizytach, push" />
          </View>
          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>Promocje i nowości — push</Text>
            <AppSwitch value={promoPush} onValueChange={setPromoPush} trackColor={{ false: '#E5E5EA', true: '#6d28d9' }} accessibilityLabel="Promocje i nowości, push" />
          </View>
          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>Promocje i nowości — e-mail</Text>
            <AppSwitch value={promoEmail} onValueChange={setPromoEmail} trackColor={{ false: '#E5E5EA', true: '#6d28d9' }} accessibilityLabel="Promocje i nowości, e-mail" />
          </View>
        </View>
        <Text style={styles.subtitle}>{PROMO_HINT}</Text>
        <ConsentLabel text={PROMO_WITHDRAW_HINT} />

        <TouchableOpacity
          style={[styles.saveBtn, saving && styles.saveDisabled]}
          onPress={save}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.saveText}>{t('common.save')}</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: pageFill('#F8FAFC') },
  scroll: { paddingHorizontal: 20, paddingBottom: 40 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: 12,
  },
  backBtn: { marginRight: 14 },
  title: { fontSize: 22, fontWeight: '800', color: Colors.light.text },
  subtitle: { color: '#64748B', marginBottom: 18, lineHeight: 20 },
  label: {
    fontSize: 12,
    fontWeight: '800',
    color: '#64748B',
    textTransform: 'uppercase',
    marginBottom: 8,
    marginTop: 8,
  },
  group: {
    backgroundColor: '#fff',
    borderRadius: 16,
    marginBottom: 16,
    overflow: 'hidden',
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E2E8F0',
  },
  optionActive: { backgroundColor: '#F5F3FF' },
  optionText: { fontSize: 15, color: '#334155', fontWeight: '600' },
  optionTextActive: { color: Colors.light.accent },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E2E8F0',
  },
  switchLabel: { fontSize: 15, color: '#334155', fontWeight: '600', flex: 1, paddingRight: 12 },
  saveBtn: {
    backgroundColor: Colors.light.accent,
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  saveDisabled: { opacity: 0.6 },
  saveText: { color: '#fff', fontWeight: '800', fontSize: 16 },
});
