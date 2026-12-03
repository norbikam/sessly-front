import { Link, Stack } from 'expo-router';
import { StyleSheet } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { Seo } from '@/components/Seo';

export default function NotFoundScreen() {
  return (
    <>
      <Seo
        title="Nie znaleziono strony"
        description="Ta strona nie istnieje w Sessly."
        noindex
      />
      <Stack.Screen options={{ title: 'Nie znaleziono' }} />
      <ThemedView style={styles.container}>
        <ThemedText type="title">Nie ma takiej strony.</ThemedText>
        <Link href="/(tabs)" style={styles.link}>
          <ThemedText type="link">Przejdź do salonów</ThemedText>
        </Link>
      </ThemedView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  link: {
    marginTop: 15,
    paddingVertical: 15,
    minHeight: 44,
  },
});
