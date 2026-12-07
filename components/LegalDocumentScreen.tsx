import React from 'react';
import {
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import Colors from '../constants/Colors';
import { goBackToApp } from '../utils/navigation';
import { Seo } from './Seo';
import { pageFill } from '@/constants/webPaper';

type Props = {
  title: string;
  body: string;
  path?: string;
  showBack?: boolean;
  showAccountDeletionLink?: boolean;
};

function anchorFor(text: string): string | undefined {
  if (/§\s*37\b/.test(text)) return 'paragraf-37';
  if (/^4a\b/.test(text)) return '4a';
  if (/^11\b/.test(text)) return '11';
  return undefined;
}

function Inline({ text }: { text: string }) {
  const parts = text.split(/(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*)/g).filter(Boolean);
  return (
    <Text>
      {parts.map((part, index) => {
        const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
        if (link) {
          return (
            <Text
              key={`${part}-${index}`}
              style={styles.link}
              onPress={() => {
                if (Platform.OS === 'web' && typeof window !== 'undefined') {
                  window.open(link[2], '_blank', 'noopener');
                  return;
                }
                void Linking.openURL(link[2]);
              }}
            >
              {link[1]}
            </Text>
          );
        }
        const strong = part.match(/^\*\*([^*]+)\*\*$/);
        if (strong) return <Text key={`${part}-${index}`} style={styles.strong}>{strong[1]}</Text>;
        return <Text key={`${part}-${index}`}>{part}</Text>;
      })}
    </Text>
  );
}

export function LegalDocumentScreen({
  title,
  body,
  path,
  showBack = true,
  showAccountDeletionLink = false,
}: Props) {
  const blocks = body
    .replace(/^#\s+.+(?:\n+|$)/, '')
    .trim()
    .split(/\n{2,}/);

  return (
    <View style={styles.container}>
      <Seo title={title} path={path} description={title} />
      <View style={styles.header}>
        {showBack ? (
          <TouchableOpacity
            onPress={() => goBackToApp(router, '/(tabs)')}
            style={styles.backBtn}
            accessibilityRole="button"
            accessibilityLabel="Wróć"
          >
            <Ionicons name="arrow-back" size={24} color={Colors.light.text} />
          </TouchableOpacity>
        ) : (
          <View style={styles.backBtn} />
        )}
        <Text style={styles.title} numberOfLines={2}>{title}</Text>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        {blocks.map((block, index) => {
          const trimmed = block.trim();
          if (!trimmed) return null;
          if (/^###\s+/.test(trimmed)) {
            const text = trimmed.replace(/^###\s+/, '');
            return <Text key={`h3-${index}`} nativeID={anchorFor(text)} style={styles.h3}>{text}</Text>;
          }
          if (/^##\s+/.test(trimmed)) {
            const text = trimmed.replace(/^##\s+/, '');
            return <Text key={`h2-${index}`} nativeID={anchorFor(text)} style={styles.h2}>{text}</Text>;
          }
          if (trimmed.startsWith('|')) {
            const rows = trimmed.split('\n').filter((line) => !/^\|\s*-/.test(line));
            return (
              <View key={`table-${index}`} style={styles.table}>
                {rows.map((line, rowIndex) => {
                  const cells = line.split('|').map((cell) => cell.trim()).filter(Boolean);
                  if (!cells.length) return null;
                  return (
                    <Text key={`${index}-${rowIndex}`} style={styles.body}>
                      <Inline text={cells.join(' — ')} />
                    </Text>
                  );
                })}
              </View>
            );
          }
          return (
            <Text key={`p-${index}`} style={styles.body}>
              <Inline text={trimmed} />
            </Text>
          );
        })}
        {showAccountDeletionLink ? (
          <TouchableOpacity onPress={() => router.push('/usun-konto')} accessibilityRole="link" style={styles.deletionLink}>
            <Text style={styles.deletionLinkText}>Jak usunąć konto — instrukcja</Text>
          </TouchableOpacity>
        ) : null}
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
  backBtn: { width: 44, height: 44, marginRight: 8, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, fontSize: 18, fontWeight: '800', color: '#0F172A' },
  content: { padding: 20, paddingBottom: 48, width: '100%', maxWidth: 820, alignSelf: 'center', gap: 10 },
  h2: { fontSize: 20, fontWeight: '800', color: '#0F172A', marginTop: 12 },
  h3: { fontSize: 17, fontWeight: '800', color: '#1E293B', marginTop: 8 },
  body: { fontSize: 15, lineHeight: 23, color: '#334155' },
  table: { gap: 6, backgroundColor: '#fff', borderRadius: 12, padding: 12 },
  strong: { fontWeight: '800', color: '#0F172A' },
  link: { color: '#6D28D9', fontWeight: '800' },
  deletionLink: { minHeight: 44, justifyContent: 'center' },
  deletionLinkText: { color: '#6D28D9', fontWeight: '800' },
});
