import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { goBackToApp } from '../../utils/navigation';
import Colors from '../../constants/Colors';
import { Seo } from '../../components/Seo';
import {
  MEDICAL_ENTITY_TYPES,
  MEDICAL_PROFESSIONS,
  REGISTRY_AUTHORITIES,
} from '../../constants/legalVersions';
import { MEDICAL_ADS_NOTE, MEDICAL_FORM_INTRO, MEDICAL_FORM_TITLE, medicalDeclaration } from '../../constants/legalUi';
import { submitMedicalCredentials } from '../../api/compliance';
import { getBusinessStaff } from '../../api/staff';
import { formatApiError } from '../../api/errors';
import { notify } from '../../utils/notify';
import { useAuth } from '../../contexts/AuthContext';

export default function MedicalCredentialsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const params = useLocalSearchParams<{ id?: string; category?: string; name?: string; slug?: string }>();
  const businessId = String(params.id || '');
  const category = params.category === 'aesthetic' ? 'aesthetic' : 'doctor';
  const company = params.name || user?.organization?.name || 'firma';
  const [entityType, setEntityType] = useState<string>('medical_entity');
  const [otherType, setOtherType] = useState('');
  const [book, setBook] = useState('');
  const [authority, setAuthority] = useState<string>(REGISTRY_AUTHORITIES[0]);
  const [people, setPeople] = useState<{ id: string; name: string; profession: string; pwz: string }[]>([]);
  const [accepted, setAccepted] = useState(false);
  const slug = String(params.slug || '');

  useEffect(() => {
    if (!slug) return;
    void getBusinessStaff(slug).then((rows) => {
      setPeople(rows.map((person) => ({
        id: person.id,
        name: [person.first_name, person.last_name].filter(Boolean).join(' ') || person.username,
        profession: MEDICAL_PROFESSIONS[0],
        pwz: '',
      })));
    }).catch(() => undefined);
  }, [slug]);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!businessId) {
      notify('Brak lokalizacji', 'Najpierw zapisz miejsce, potem złóż oświadczenie.');
      return;
    }
    if (!book.trim() || !authority || !accepted) {
      notify('Uzupełnij oświadczenie', 'Podaj numer księgi, organ i zaznacz oświadczenie.');
      return;
    }
    try {
      setSaving(true);
      await submitMedicalCredentials(businessId, {
        category,
        medical_entity_type: entityType,
        medical_entity_type_other: entityType === 'other' ? otherType.trim() : undefined,
        rpwdl_book_number: book.trim(),
        rpwdl_registry_authority: authority,
        medical_declaration: true,
        staff: people.filter((person) => person.pwz.trim()).map((person) => ({
          id: person.id,
          profession: person.profession,
          pwz_number: person.pwz.trim(),
        })),
      });
      notify('Wysłane', 'Lokalizacja ma status „Oczekuje na weryfikację uprawnień” i nie jest widoczna w wyszukiwarce, dopóki jej nie potwierdzimy.');
      goBackToApp(router, '/(tabs)');
    } catch (error) {
      notify('Nie udało się wysłać', formatApiError(error, 'Sprawdź dane RPWDL.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <Seo title="Uprawnienia medyczne" noindex />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => goBackToApp(router, '/(tabs)')} style={styles.back}>
          <Ionicons name="arrow-back" size={24} color="#0F172A" />
        </TouchableOpacity>
        <Text style={styles.title}>{MEDICAL_FORM_TITLE}</Text>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.body}>{MEDICAL_FORM_INTRO}</Text>
        <Text style={styles.label}>Forma działalności</Text>
        {MEDICAL_ENTITY_TYPES.map((item) => (
          <TouchableOpacity key={item.id} style={styles.row} onPress={() => setEntityType(item.id)}>
            <Ionicons name={entityType === item.id ? 'radio-button-on' : 'radio-button-off'} size={20} color="#7C3AED" />
            <Text style={styles.rowText}>{item.label}</Text>
          </TouchableOpacity>
        ))}
        {entityType === 'other' ? (
          <TextInput value={otherType} onChangeText={setOtherType} placeholder="Jaka forma?" style={styles.input} />
        ) : null}
        <Text style={styles.label}>Numer księgi rejestrowej w RPWDL</Text>
        <TextInput value={book} onChangeText={setBook} style={styles.input} autoCapitalize="characters" />
        <Text style={styles.label}>Organ prowadzący rejestr</Text>
        {REGISTRY_AUTHORITIES.map((item) => (
          <TouchableOpacity key={item} style={styles.row} onPress={() => setAuthority(item)}>
            <Ionicons name={authority === item ? 'radio-button-on' : 'radio-button-off'} size={18} color="#7C3AED" />
            <Text style={styles.rowText}>{item}</Text>
          </TouchableOpacity>
        ))}
        <Text style={styles.label}>Pracownicy tej lokalizacji — zawód i numer PWZ</Text>
        {people.length === 0 ? <Text style={styles.note}>Brak pracowników do przypisania. Możesz złożyć oświadczenie i dodać numery PWZ później.</Text> : null}
        {people.map((person) => (
          <View key={person.id} style={styles.staffCard}>
            <Text style={styles.rowText}>{person.name}</Text>
            {MEDICAL_PROFESSIONS.map((item) => (
              <TouchableOpacity
                key={item}
                style={styles.row}
                onPress={() => setPeople((current) => current.map((row) => row.id === person.id ? { ...row, profession: item } : row))}
              >
                <Ionicons name={person.profession === item ? 'radio-button-on' : 'radio-button-off'} size={18} color="#7C3AED" />
                <Text style={styles.rowText}>{item}</Text>
              </TouchableOpacity>
            ))}
            <TextInput
              value={person.pwz}
              onChangeText={(value) => setPeople((current) => current.map((row) => row.id === person.id ? { ...row, pwz: value } : row))}
              placeholder="Numer prawa wykonywania zawodu"
              style={styles.input}
            />
          </View>
        ))}
        <TouchableOpacity style={styles.row} onPress={() => setAccepted((value) => !value)}>
          <Ionicons name={accepted ? 'checkbox' : 'square-outline'} size={22} color="#7C3AED" />
          <Text style={styles.rowText}>{medicalDeclaration(company)}</Text>
        </TouchableOpacity>
        <Text style={styles.note}>{MEDICAL_ADS_NOTE}</Text>
        <TouchableOpacity style={styles.button} onPress={() => void save()} disabled={saving}>
          <Text style={styles.buttonText}>{saving ? 'Wysyłanie…' : 'Złóż oświadczenie'}</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 16, paddingTop: 48, backgroundColor: '#fff' },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, fontSize: 18, fontWeight: '800', color: '#0F172A' },
  content: { padding: 16, gap: 8, paddingBottom: 40 },
  body: { fontSize: 15, lineHeight: 22, color: '#334155' },
  label: { marginTop: 10, fontWeight: '800', color: '#0F172A' },
  row: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', minHeight: 44, paddingVertical: 4 },
  rowText: { flex: 1, color: '#1E293B', lineHeight: 20 },
  input: { borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 12, minHeight: 48, paddingHorizontal: 12, backgroundColor: '#fff', color: '#0F172A' },
  note: { color: '#64748B', fontSize: 13, lineHeight: 18 },
  staffCard: { gap: 6, marginBottom: 8 },
  button: { minHeight: 48, borderRadius: 12, backgroundColor: Colors.light.accent, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  buttonText: { color: '#fff', fontWeight: '800' },
});
