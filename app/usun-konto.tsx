import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
  Linking,
} from 'react-native';
import { RemoteImage as Image } from '../components/RemoteImage';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Seo } from '../components/Seo';
import Colors from '../constants/Colors';
import { goBackToApp } from '../utils/navigation';
import { pageFill } from '@/constants/webPaper';

const MAILTO = 'mailto:support@sessly.pl?subject=Usuni%C4%99cie%20konta';

const DELETED = [
  'konto i profil',
  'imię i nazwisko',
  'adres e-mail',
  'numer telefonu',
  'avatar',
  'ulubione salony',
  'tokeny powiadomień push',
  'dla właściciela salonu — jego lokale w Sessly',
];

const RETAINED = [
  'Rezerwacje i rozliczenia — przez okres wymagany przepisami, zwykle do 6 lat (roszczenia i obowiązki księgowe), potem ograniczenie lub anonimizacja.',
  'Logi techniczne — zwykle do 90 dni, dłużej wyłącznie przy wyjaśnianiu incydentu.',
  'Korespondencja ze wsparciem — zwykle do 3 lat od zakończenia sprawy.',
  'Dane u Salonu — Salon, u którego była wizyta, przetwarza dane wizyty jako odrębny administrator. Tych danych Sessly nie usuwa w jego imieniu.',
];

export default function PublicDeleteAccountPage() {
  return (
    <View style={styles.container}>
      <Seo
        title="Usunięcie konta"
        description="Jak usunąć konto Sessly: w aplikacji (Konto → Usuń konto, wymagane hasło) albo e-mailem na support@sessly.pl. Deweloper: SESSLY sp. z o.o."
        path="/usun-konto"
      />
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => goBackToApp(router, '/privacy')}
          style={styles.backBtn}
          accessibilityRole="button"
          accessibilityLabel="Wróć"
        >
          <Ionicons name="arrow-back" size={24} color={Colors.light.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Usunięcie konta</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.brand}>
          <Image
            source={require('../assets/images/sessly-mark.png')}
            style={styles.logo}
            contentFit="cover"
            accessibilityLabel="Logo Sessly"
          />
          <View style={styles.brandText}>
            <Text style={styles.appName}>Sessly</Text>
            <Text style={styles.developer}>Deweloper: SESSLY sp. z o.o.</Text>
          </View>
        </View>

        <Text style={styles.lead}>
          Ta instrukcja jest publiczna i nie wymaga logowania.
        </Text>

        <View style={styles.card}>
          <Text style={styles.heading}>Usunięcie konta w aplikacji</Text>
          <Text style={styles.copy}>
            Konto usuwasz samodzielnie po zalogowaniu. Hasło jest wymagane, żeby potwierdzić, że to Twoja decyzja.
          </Text>
          <Text style={styles.copy}>1. Otwórz aplikację Sessly i zaloguj się.</Text>
          <Text style={styles.copy}>2. Wejdź w Konto, a następnie wybierz Usuń konto.</Text>
          <Text style={styles.copy}>3. Potwierdź operację hasłem do konta.</Text>
          <Text style={styles.copy}>
            Właściciel salonu przy usuwaniu konta usuwa też swoje lokale w Sessly (wizytówkę wraz z powiązanymi usługami, grafikiem i danymi firmy).
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.heading}>Prośba bez aplikacji</Text>
          <Text style={styles.copy}>
            Jeśli nie możesz skorzystać z aplikacji, wyślij wiadomość z adresu e-mail przypisanego do konta na support@sessly.pl. W temacie wpisz: Usunięcie konta.
          </Text>
          <TouchableOpacity
            style={styles.mailBtn}
            onPress={() => void Linking.openURL(MAILTO)}
            accessibilityRole="link"
            accessibilityLabel="Napisz na support@sessly.pl z tematem Usunięcie konta"
          >
            <Ionicons name="mail-outline" size={18} color="#fff" />
            <Text style={styles.mailBtnText}>Napisz: Usunięcie konta</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.card}>
          <Text style={styles.heading}>Jakie dane usuwamy</Text>
          <Text style={styles.copy}>Wraz z kontem usuwamy:</Text>
          {DELETED.map((item) => (
            <Text key={item} style={styles.bullet}>• {item}</Text>
          ))}
          <Text style={styles.copy}>
            Zgody marketingowe wygasają z chwilą usunięcia konta albo wcześniej, gdy je cofniesz.
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.heading}>Co może zostać i na jak długo</Text>
          <Text style={styles.copy}>
            Usunięcie konta nie zawsze oznacza natychmiastowe usunięcie wszystkich danych. Zakres i terminy są takie same jak w Polityce prywatności:
          </Text>
          {RETAINED.map((item) => (
            <Text key={item} style={styles.bullet}>• {item}</Text>
          ))}
          <TouchableOpacity onPress={() => router.push('/privacy')} accessibilityRole="link">
            <Text style={styles.link}>Polityka prywatności</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.card}>
          <Text style={styles.heading}>Czas realizacji</Text>
          <Text style={styles.copy}>
            Żądanie usunięcia realizujemy bez zbędnej zwłoki, nie później niż w ciągu 30 dni od jego otrzymania.
          </Text>
        </View>

        <Text style={styles.footnote}>
          SESSLY sp. z o.o. · ul. Wileńska 39 Box 99, 76-200 Słupsk · NIP 8393264130 · support@sessly.pl
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: pageFill('#F8FAFC') },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  backBtn: { width: 36, marginRight: 12 },
  title: { flex: 1, fontSize: 18, fontWeight: '800', color: Colors.light.text },
  content: { padding: 20, paddingBottom: 48 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 16 },
  logo: { width: 64, height: 64, borderRadius: 16 },
  brandText: { flex: 1 },
  appName: { fontSize: 28, fontWeight: '800', color: Colors.light.text, letterSpacing: -0.4 },
  developer: { marginTop: 2, fontSize: 14, fontWeight: '600', color: '#64748B' },
  lead: { fontSize: 15, lineHeight: 22, color: '#334155', marginBottom: 16 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 18,
    marginBottom: 12,
  },
  heading: { fontSize: 17, fontWeight: '800', color: '#111', marginBottom: 8 },
  copy: { fontSize: 14, lineHeight: 21, color: '#334155', marginBottom: 8 },
  bullet: { fontSize: 14, lineHeight: 21, color: '#334155', marginBottom: 4, paddingLeft: 2 },
  mailBtn: {
    marginTop: 4,
    backgroundColor: '#8B5CF6',
    borderRadius: 14,
    minHeight: 48,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  mailBtnText: { color: '#fff', fontWeight: '800', fontSize: 15 },
  link: { marginTop: 8, color: '#8B5CF6', fontWeight: '700', fontSize: 14 },
  footnote: { marginTop: 8, fontSize: 12, lineHeight: 18, color: '#94A3B8' },
});
