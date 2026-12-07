import React from 'react';
import { Linking, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { goBackToApp } from '../utils/navigation';
import { Seo } from '../components/Seo';
import { RANKING_BODY, TERMS_URL } from '../constants/legalVersions';
import { pageFill } from '@/constants/webPaper';

export default function RankingScreen() {
  const router = useRouter();
  return (
    <View style={styles.container}>
      <Seo
        title="Jak działa kolejność wyników"
        description="Kolejność salonów w Sessly: dopasowanie, odległość, oceny i kompletność profilu. Bez płatnych miejsc."
        path="/ranking"
      />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => goBackToApp(router, '/(tabs)')} style={styles.back}>
          <Ionicons name="arrow-back" size={24} color="#0F172A" />
        </TouchableOpacity>
        <Text style={styles.title}>Jak działa kolejność wyników</Text>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        {RANKING_BODY.split('\n\n').filter(Boolean).map((paragraph) => (
          <Text key={paragraph.slice(0, 32)} style={styles.body}>{paragraph}</Text>
        ))}
        <Text
          style={styles.link}
          onPress={() => {
            if (Platform.OS === 'web' && typeof window !== 'undefined') {
              window.location.assign('/terms#paragraf-37');
              return;
            }
            void Linking.openURL(`${TERMS_URL}#paragraf-37`);
          }}
        >
          § 37 Regulaminu
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: pageFill('#F8FAFC') },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 16, paddingTop: 48, backgroundColor: '#fff' },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, fontSize: 18, fontWeight: '800', color: '#0F172A' },
  content: { padding: 20, gap: 12, paddingBottom: 48 },
  lead: { fontSize: 16, lineHeight: 24, color: '#0F172A' },
  item: { fontSize: 15, lineHeight: 22, color: '#1E293B' },
  body: { fontSize: 15, lineHeight: 22, color: '#334155' },
  link: { color: '#7C3AED', fontWeight: '800', minHeight: 44 },
  notice: { marginTop: 12, color: '#64748B', fontSize: 13, lineHeight: 18 },
});
