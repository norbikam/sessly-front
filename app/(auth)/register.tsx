import React, { useMemo, useState } from 'react';
import { 
  View, Text, TextInput, TouchableOpacity, StyleSheet, 
  KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator, TextInputProps
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { goBackToApp } from '../../utils/navigation';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { lookupBusinessRegistry } from '../../api/business';
import { useLocale } from '../../contexts/LocaleContext';
import Colors from '../../constants/Colors';
import { notify } from '../../utils/notify';
import { customerPromoConsents, salonRegistrationConsents } from '../../api/compliance';
import { DiscountCodeField } from '../../components/billing/DiscountCodeField';
import { openStoreOfferCode } from '../../utils/purchases';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ENTREPRENEUR_TEMPLATE, CLIENT_TERMS_LABEL, DPA_ACCEPT_LABEL, JDG_BODY, JDG_CHECK, JDG_TITLE, PROMO_EMAIL_LABEL, PROMO_HINT, PROMO_PUSH_LABEL, TERMS_ACCEPT_LABEL, fill } from '../../constants/legalUi';
import { TERMS_VERSION } from '../../constants/legalVersions';
import { ConsentLabel } from '../../components/legal/ConsentLabel';
import { validateDiscountCode } from '../../api/payments';
import { formatApiError } from '../../api/errors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getPasswordRuleStatus, getPasswordValidationError } from '../../utils/password';
import { Seo } from '../../components/Seo';

type Role = 'customer' | 'business_owner';

type FormFieldProps = TextInputProps & {
  label: string;
  icon?: keyof typeof Ionicons.glyphMap;
  containerStyle?: object;
};

function FormField({ label, icon, containerStyle, style, ...props }: FormFieldProps) {
  return (
    <View style={[styles.field, containerStyle]}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={styles.inputGroup}>
        {icon ? <Ionicons name={icon} size={20} color="#64748B" style={styles.inputIcon} /> : null}
        <TextInput
          {...props}
          style={[styles.input, style]}
          placeholderTextColor="#64748B"
          selectionColor={Colors.light.accent}
        />
      </View>
    </View>
  );
}

function CheckRow({ checked, onPress, text }: { checked: boolean; onPress: () => void; text: string }) {
  return (
    <TouchableOpacity style={styles.termsRow} onPress={onPress} activeOpacity={0.8}>
      <View style={[styles.checkbox, checked && styles.checkboxOn]}>
        {checked ? <Ionicons name="checkmark" size={14} color="#fff" /> : null}
      </View>
      <ConsentLabel text={text} />
    </TouchableOpacity>
  );
}

export default function RegisterScreen() {
  const router = useRouter();
  const { register, isLoggedIn } = useAuth();
  const { t } = useLocale();
  const insets = useSafeAreaInsets();
  
  const params = useLocalSearchParams<{ role?: string | string[] }>();
  const requestedRole = Array.isArray(params.role) ? params.role[0] : params.role;
  const [role, setRole] = useState<Role>(
    requestedRole === 'business' || requestedRole === 'business_owner' ? 'business_owner' : 'customer',
  );
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  // Dane Użytkownika
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [nip, setNip] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [legalAddress, setLegalAddress] = useState('');
  const [legalCity, setLegalCity] = useState('');
  const [legalPostalCode, setLegalPostalCode] = useState('');
  const [lookingUpNip, setLookingUpNip] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [acceptedDpa, setAcceptedDpa] = useState(false);
  const [acceptedEntrepreneur, setAcceptedEntrepreneur] = useState(false);
  const [professionalDeclared, setProfessionalDeclared] = useState(false);
  const [promoPush, setPromoPush] = useState(false);
  const [promoEmail, setPromoEmail] = useState(false);
  const [discountCode, setDiscountCode] = useState('');
  const [discountError, setDiscountError] = useState<string | null>(null);

  const passwordRules = useMemo(() => getPasswordRuleStatus(password), [password]);
  const passwordsMatch = passwordConfirm.length === 0 || password === passwordConfirm;

  const digitsOnly = (value: string) => value.replace(/\D/g, '');

  const handleNipLookup = async () => {
    const cleanNip = digitsOnly(nip);
    if (cleanNip.length !== 10) {
      notify('NIP', 'Podaj 10-cyfrowy NIP, aby pobrać dane firmy.');
      return;
    }
    try {
      setLookingUpNip(true);
      const company = await lookupBusinessRegistry(cleanNip);
      setNip(company.nip);
      if (company.name) setOrganizationName(company.name);
      if (company.address_line1) setLegalAddress(company.address_line1);
      else if (company.address) setLegalAddress(company.address);
      if (company.city) setLegalCity(company.city);
      if (company.postal_code) setLegalPostalCode(company.postal_code);
      notify('Znaleziono firmę', company.regon ? `REGON: ${company.regon}` : 'Uzupełniliśmy dane rozliczeniowe.');
    } catch (error: any) {
      notify(
        'Nie znaleziono firmy',
        error?.response?.data?.detail || error?.message || 'Sprawdź numer NIP.',
      );
    } finally {
      setLookingUpNip(false);
    }
  };

  const handleRegister = async () => {
    setFormError('');
    const cleanUsername = username.trim();
    if (!cleanUsername || !email || !password || !passwordConfirm) {
      const msg = 'Wypełnij wszystkie wymagane pola użytkownika.';
      setFormError(msg);
      notify('Błąd', msg);
      return;
    }
    if (/\s/.test(cleanUsername)) {
      const msg = t('auth.usernameSpaces');
      setFormError(msg);
      notify('Błąd', msg);
      return;
    }
    const passwordError = getPasswordValidationError(password);
    if (passwordError) {
      setFormError(passwordError);
      notify('Hasło', passwordError);
      return;
    }
    if (password !== passwordConfirm) {
      const msg = 'Hasła nie są identyczne.';
      setFormError(msg);
      notify('Błąd', msg);
      return;
    }

    if (!phoneNumber.trim()) {
      const msg = 'Podaj numer telefonu.';
      setFormError(msg);
      notify('Błąd', msg);
      return;
    }

    const cleanNip = digitsOnly(nip);
    if (role === 'business_owner') {
      if (cleanNip.length !== 10) {
        const msg = 'Podaj poprawny, 10-cyfrowy NIP firmy — jest wymagany do rozliczeń.';
        setFormError(msg);
        notify('Błąd', msg);
        return;
      }
      if (!legalAddress.trim() || !legalCity.trim() || !legalPostalCode.trim()) {
        const msg = 'Uzupełnij adres do rozliczeń (ulica, miasto, kod).';
        setFormError(msg);
        notify('Błąd', msg);
        return;
      }
    }

    if (role === 'business_owner' && Platform.OS === 'web' && discountCode.trim()) {
      try {
        await validateDiscountCode(discountCode.trim().toUpperCase());
      } catch (error) {
        const status = (error as { response?: { status?: number } })?.response?.status;
        if (status !== 401) {
          const message = formatApiError(error, 'Nie udało się sprawdzić kodu rabatowego.');
          setDiscountError(message);
          setFormError(message);
          notify('Kod rabatowy', message);
          return;
        }
      }
    }

    if (role === 'business_owner' && Platform.OS === 'web' && discountError) {
      setFormError(discountError);
      notify('Kod rabatowy', discountError);
      return;
    }

    if (role === 'business_owner') {
      if (!acceptedEntrepreneur || !acceptedTerms || !acceptedDpa) {
        const msg = 'Zaznacz oświadczenie przedsiębiorcy, regulamin z cennikiem i umowę powierzenia. Każde jest osobne i wymagane.';
        setFormError(msg);
        notify('Błąd', msg);
        return;
      }
    } else if (!acceptedTerms) {
      const msg = 'Zaakceptuj regulamin i politykę prywatności.';
      setFormError(msg);
      notify('Błąd', msg);
      return;
    }

    const payload: any = {
      username: cleanUsername,
      email: email.trim(),
      first_name: firstName,
      last_name: lastName,
      password,
      password2: passwordConfirm,
      role,
      phone_number: phoneNumber.trim(),
    };

    if (role === 'business_owner') {
      payload.organization_name = organizationName.trim() || `${firstName} ${lastName}`.trim() || cleanUsername;
      payload.nip = cleanNip;
      payload.legal_address_line1 = legalAddress.trim();
      payload.legal_city = legalCity.trim();
      payload.legal_postal_code = legalPostalCode.trim();
      payload.legal_country = 'Polska';
      Object.assign(payload, salonRegistrationConsents({ professional: professionalDeclared }));
      if (Platform.OS === 'web' && discountCode.trim()) {
        payload.discount_code = discountCode.trim().toUpperCase();
      }
    } else {
      Object.assign(payload, customerPromoConsents({ push: promoPush, email: promoEmail }), {
        accept_terms: true,
        terms_version: TERMS_VERSION,
      });
    }

    try {
      setLoading(true);
      const res = await register(payload);
      if (res.success) {
        if (res.requiresVerification) {
          notify('Sprawdź pocztę', 'Wysłaliśmy 6-cyfrowy kod potwierdzający.');
          router.replace({ pathname: '/(auth)/verify-email', params: { email: email.trim() } });
        } else {
          notify(
            'Konto gotowe',
            role === 'business_owner'
              ? 'Jesteś zalogowany. Dodaj pierwsze miejsce.'
              : 'Jesteś zalogowany.',
          );
          await AsyncStorage.setItem('@sessly_promo_prompt_v1', '1');
          router.replace(role === 'business_owner' ? '/business/add-location' as never : '/(tabs)');
        }
      } else {
        setFormError(res.error || 'Nie udało się założyć konta.');
        notify('Błąd rejestracji', res.error || 'Nie udało się założyć konta.');
      }
    } catch (e: any) {
      const msg = e.message || 'Wystąpił nieoczekiwany błąd.';
      setFormError(msg);
      notify('Błąd', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
      style={styles.container}
    >
      <Seo
        title="Załóż konto"
        description="Utwórz konto Sessly — dla klientów oraz salonów beauty i wellness."
        path="/register"
      />
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingTop: Math.max(insets.top, 20), paddingBottom: insets.bottom + 40 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.shell}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => goBackToApp(router, '/(auth)/login')} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={Colors.light.text} />
          </TouchableOpacity>
          <Image
            source={require('../../assets/images/sessly-mark.png')}
            style={styles.logo}
            contentFit="contain"
            accessibilityLabel="Logo Sessly"
          />
          <Text style={styles.title}>Dołącz do Sessly</Text>
          <Text style={styles.subtitle}>Wybierz typ konta i uzupełnij dane</Text>
        </View>

        {/* Tab Selector */}
        <View style={styles.tabContainer}>
          <TouchableOpacity 
            style={[styles.tab, role === 'customer' && styles.tabActive]}
            onPress={() => setRole('customer')}
          >
            <Ionicons name="person-outline" size={18} color={role === 'customer' ? '#fff' : Colors.light.textSecondary} />
            <Text style={[styles.tabText, role === 'customer' && styles.tabTextActive]}>Dla Klienta</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.tab, role === 'business_owner' && styles.tabActive]}
            onPress={() => setRole('business_owner')}
          >
            <Ionicons name="storefront-outline" size={18} color={role === 'business_owner' ? '#fff' : Colors.light.textSecondary} />
            <Text style={[styles.tabText, role === 'business_owner' && styles.tabTextActive]}>Dla Biznesu</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.formCard}>
          {formError ? <Text style={styles.formError}>{formError}</Text> : null}
          <Text style={styles.sectionTitle}>Twoje Dane</Text>
          <FormField
            label={`${t('auth.usernameLogin')} *`}
            icon="person-outline"
            placeholder={t('auth.usernameHint')}
            value={username}
            onChangeText={(text) => setUsername(text.replace(/\s/g, ''))}
            autoCapitalize="none"
            autoCorrect={false}
          />
          <FormField label="E-mail *" icon="mail-outline" placeholder="anna@example.com" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
          <FormField
            label="Telefon *"
            icon="call-outline"
            placeholder="+48 500 000 000"
            value={phoneNumber}
            onChangeText={setPhoneNumber}
            keyboardType="phone-pad"
          />
          
          <View style={styles.row}>
            <FormField label="Imię" containerStyle={styles.rowField} placeholder="Anna" value={firstName} onChangeText={setFirstName} />
            <FormField label="Nazwisko" containerStyle={styles.rowField} placeholder="Nowak" value={lastName} onChangeText={setLastName} />
          </View>

          <FormField
            label="Hasło *"
            icon="lock-closed-outline"
            placeholder="Np. Sessly123!"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete="new-password"
            textContentType="newPassword"
          />
          {password.length > 0 ? (
            <View style={styles.passwordRules}>
              {passwordRules.map((rule) => (
                <View key={rule.id} style={styles.passwordRuleRow}>
                  <Ionicons
                    name={rule.met ? 'checkmark-circle' : 'ellipse-outline'}
                    size={16}
                    color={rule.met ? '#16A34A' : '#94A3B8'}
                  />
                  <Text style={[styles.passwordRuleText, rule.met && styles.passwordRuleMet]}>
                    {rule.label}
                  </Text>
                </View>
              ))}
            </View>
          ) : (
            <Text style={styles.passwordHint}>
              Min. 8 znaków, wielka i mała litera, cyfra oraz znak specjalny.
            </Text>
          )}
          <FormField
            label="Powtórz hasło *"
            icon="shield-checkmark-outline"
            placeholder="Wpisz hasło ponownie"
            value={passwordConfirm}
            onChangeText={setPasswordConfirm}
            secureTextEntry
            autoComplete="new-password"
            textContentType="newPassword"
          />
          {passwordConfirm.length > 0 && !passwordsMatch ? (
            <Text style={styles.passwordMismatch}>Hasła nie są identyczne.</Text>
          ) : null}
        </View>

        {role === 'business_owner' && (
          <View style={styles.formCard}>
            <Text style={styles.sectionTitle}>Dane do rozliczeń</Text>
            <Text style={styles.businessHint}>
              To dane firmy (NIP, adres rozliczeniowy). Adres miejsca wykonywania usług dodasz osobno po zalogowaniu.
            </Text>
            <View style={styles.nipRow}>
              <FormField
                label="NIP *"
                icon="document-text-outline"
                placeholder="10 cyfr"
                value={nip}
                onChangeText={setNip}
                keyboardType="number-pad"
                maxLength={13}
                containerStyle={styles.nipField}
              />
              <TouchableOpacity
                style={styles.lookupButton}
                onPress={handleNipLookup}
                disabled={lookingUpNip || digitsOnly(nip).length < 10}
              >
                {lookingUpNip
                  ? <ActivityIndicator color="#fff" />
                  : <Text style={styles.lookupButtonText}>Pobierz</Text>}
              </TouchableOpacity>
            </View>
            <FormField
              label="Nazwa firmy *"
              icon="business-outline"
              placeholder="np. Studio Urody Anna"
              value={organizationName}
              onChangeText={setOrganizationName}
            />
            <FormField
              label="Ulica i numer (rozliczenia) *"
              icon="home-outline"
              placeholder="ul. Przykładowa 10"
              value={legalAddress}
              onChangeText={setLegalAddress}
            />
            <View style={styles.row}>
              <FormField
                label="Miasto *"
                containerStyle={styles.cityField}
                placeholder="Warszawa"
                value={legalCity}
                onChangeText={setLegalCity}
              />
              <FormField
                label="Kod *"
                containerStyle={styles.zipField}
                placeholder="00-000"
                value={legalPostalCode}
                onChangeText={setLegalPostalCode}
              />
            </View>
          </View>
        )}

        {role === 'business_owner' ? (
          <>
            {Platform.OS === 'web' ? (
              <DiscountCodeField
                authenticated={isLoggedIn}
                onChange={(next, _quote, error) => {
                  setDiscountCode(next);
                  setDiscountError(error);
                }}
              />
            ) : (
              <TouchableOpacity
                style={styles.storeCodeBtn}
                onPress={() => {
                  void openStoreOfferCode().then((result) => notify('Kod rabatowy', result.message));
                }}
              >
                <Text style={styles.storeCodeText}>Masz kod rabatowy?</Text>
              </TouchableOpacity>
            )}
            <CheckRow checked={acceptedEntrepreneur} onPress={() => setAcceptedEntrepreneur((v) => !v)} text={fill(ENTREPRENEUR_TEMPLATE, { nazwa_firmy: organizationName.trim() || 'firma', nip: digitsOnly(nip) || '—' })} />
            <CheckRow checked={acceptedTerms} onPress={() => setAcceptedTerms((v) => !v)} text={TERMS_ACCEPT_LABEL} />
            <CheckRow checked={acceptedDpa} onPress={() => setAcceptedDpa((v) => !v)} text={DPA_ACCEPT_LABEL} />
            <Text style={styles.sectionTitle}>{JDG_TITLE}</Text>
            <Text style={styles.businessHint}>{JDG_BODY}</Text>
            <CheckRow checked={professionalDeclared} onPress={() => setProfessionalDeclared((v) => !v)} text={JDG_CHECK} />
          </>
        ) : (
          <>
            <CheckRow checked={acceptedTerms} onPress={() => setAcceptedTerms((v) => !v)} text={CLIENT_TERMS_LABEL} />
            <CheckRow checked={promoPush} onPress={() => setPromoPush((v) => !v)} text={PROMO_PUSH_LABEL} />
            <CheckRow checked={promoEmail} onPress={() => setPromoEmail((v) => !v)} text={PROMO_EMAIL_LABEL} />
            <Text style={styles.businessHint}>{PROMO_HINT}</Text>
          </>
        )}

        <TouchableOpacity style={styles.submitBtn} onPress={handleRegister} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitBtnText}>Załóż konto</Text>}
        </TouchableOpacity>

        <TouchableOpacity style={styles.loginLink} onPress={() => router.push('/(auth)/login')}>
          <Text style={styles.loginLinkText}>Masz już konto? <Text style={styles.loginLinkBold}>Zaloguj się</Text></Text>
        </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  scrollContent: { paddingHorizontal: 24, flexGrow: 1 },
  shell: { width: '100%', maxWidth: 560, alignSelf: 'center' },
  header: { marginBottom: 24 },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center', marginBottom: 16, shadowColor: '#000', shadowOffset: {width:0, height:2}, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
  logo: { width: 56, height: 56, borderRadius: 14, marginBottom: 16 },
  title: { fontSize: 28, fontWeight: '900', color: Colors.light.text },
  subtitle: { fontSize: 15, color: Colors.light.textSecondary, marginTop: 4 },
  
  tabContainer: { flexDirection: 'row', backgroundColor: '#E2E8F0', borderRadius: 16, padding: 4, marginBottom: 24 },
  tab: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 12, borderRadius: 12, gap: 6, paddingHorizontal: 4 },
  tabActive: { backgroundColor: Colors.light.accent, shadowColor: Colors.light.accent, shadowOffset: {width:0, height:2}, shadowOpacity: 0.2, shadowRadius: 4, elevation: 2 },
  tabText: { flexShrink: 1, fontSize: 14, fontWeight: '700', color: Colors.light.textSecondary },
  tabTextActive: { color: '#fff' },

  formCard: { backgroundColor: '#fff', padding: 20, borderRadius: 24, marginBottom: 20, shadowColor: '#4C1D95', shadowOffset: {width:0, height:4}, shadowOpacity: 0.04, shadowRadius: 10, elevation: 2 },
  formError: { fontSize: 14, color: '#EF4444', fontWeight: '700', marginBottom: 12 },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: Colors.light.text, marginBottom: 16 },
  businessHint: { fontSize: 13, color: Colors.light.textSecondary, lineHeight: 20, marginBottom: 14 },
  
  field: { marginBottom: 14 },
  fieldLabel: { fontSize: 13, fontWeight: '800', color: '#334155', marginBottom: 7, marginLeft: 2 },
  inputGroup: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8FAFC', borderRadius: 14, borderWidth: 1, borderColor: '#CBD5E1', paddingHorizontal: 16, minHeight: 54 },
  inputIcon: { marginRight: 12 },
  input: { flex: 1, minWidth: 0, fontSize: 16, color: '#0F172A', minHeight: 52, fontWeight: '500' },
  passwordHint: {
    marginTop: -6,
    marginBottom: 12,
    marginLeft: 2,
    fontSize: 12,
    lineHeight: 17,
    color: '#64748B',
    fontWeight: '500',
  },
  passwordRules: {
    marginTop: -4,
    marginBottom: 12,
    gap: 6,
    paddingHorizontal: 2,
  },
  passwordRuleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  passwordRuleText: { fontSize: 13, color: '#64748B', fontWeight: '600' },
  passwordRuleMet: { color: '#15803D' },
  passwordMismatch: {
    marginTop: -6,
    marginBottom: 10,
    marginLeft: 2,
    fontSize: 13,
    color: '#EF4444',
    fontWeight: '700',
  },
  row: { flexDirection: 'row', gap: 12 },
  rowField: { flex: 1 },
  cityField: { flex: 2 },
  zipField: { flex: 1 },
  nipRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  nipField: { flex: 1 },
  lookupButton: { height: 54, paddingHorizontal: 15, marginBottom: 14, borderRadius: 14, justifyContent: 'center', backgroundColor: Colors.light.accent },
  lookupButtonText: { color: '#fff', fontSize: 13, fontWeight: '800' },
  
  categoryContainer: { marginBottom: 16 },
  label: { fontSize: 13, fontWeight: '700', color: Colors.light.textSecondary, marginBottom: 8, marginLeft: 4 },
  catChip: { paddingHorizontal: 16, paddingVertical: 10, backgroundColor: '#F1F5F9', borderRadius: 20, borderWidth: 1, borderColor: 'transparent' },
  catChipActive: { backgroundColor: '#F5F3FF', borderColor: Colors.light.accent },
  catText: { fontSize: 13, fontWeight: '600', color: Colors.light.textSecondary },
  catTextActive: { color: Colors.light.accent, fontWeight: '700' },

  termsRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 8, marginTop: 4 },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
    backgroundColor: '#fff',
  },
  checkboxOn: { backgroundColor: Colors.light.accent, borderColor: Colors.light.accent },
  termsText: { flex: 1, fontSize: 13, color: '#64748B', lineHeight: 18 },
  termsLink: { color: Colors.light.accent, fontWeight: '800' },
  storeCodeBtn: { minHeight: 48, borderRadius: 14, borderWidth: 1, borderColor: '#CBD5E1', alignItems: 'center', justifyContent: 'center', marginBottom: 12, backgroundColor: '#fff' },
  storeCodeText: { color: '#5B21B6', fontWeight: '800', fontSize: 15 },
  submitBtn: { backgroundColor: Colors.light.accent, height: 56, borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginTop: 10, shadowColor: Colors.light.accent, shadowOffset: {width:0, height:4}, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 },
  submitBtnText: { color: '#fff', fontSize: 16, fontWeight: '800' },
  
  loginLink: { marginTop: 24, alignItems: 'center' },
  loginLinkText: { fontSize: 15, color: Colors.light.textSecondary },
  loginLinkBold: { color: Colors.light.accent, fontWeight: '800' }
});