import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { goBackToApp } from '../utils/navigation';
import { Seo } from '../components/Seo';
import { DPA_DOCUMENT } from '../constants/legalVersions';

export default function DpaPage() {
  const router = useRouter();
  return (
    <View style={styles.container}>
      <Seo title="Umowa powierzenia" description="Umowa powierzenia przetwarzania danych Sessly." path="/umowa-powierzenia" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => goBackToApp(router, '/(tabs)')} style={styles.back}>
          <Ionicons name="arrow-back" size={24} color="#0F172A" />
        </TouchableOpacity>
        <Text style={styles.title}>Umowa powierzenia</Text>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.body}>{DPA_DOCUMENT}</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: { flexDirection: 'row', alignItems: 'center', padding: 16, paddingTop: 48, backgroundColor: '#fff' },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 20, fontWeight: '800' },
  content: { padding: 20 },
  body: { fontSize: 16, lineHeight: 24, color: '#1E293B' },
});
