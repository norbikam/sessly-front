import React from 'react';
import { Linking, Platform, StyleSheet, Text } from 'react-native';

export function ConsentLabel({ text }: { text: string }) {
  const parts = text.split(/(\[[^\]]+\]\([^)]+\))/g).filter(Boolean);
  return (
    <Text style={styles.text}>
      {parts.map((part, index) => {
        const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
        if (!link) return <Text key={`${index}-${part.slice(0, 12)}`}>{part}</Text>;
        return (
          <Text
            key={link[2]}
            style={styles.link}
            accessibilityRole="link"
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
      })}
    </Text>
  );
}

const styles = StyleSheet.create({
  text: { flex: 1, fontSize: 13, color: '#334155', lineHeight: 18 },
  link: { color: '#6D28D9', fontWeight: '800' },
});
