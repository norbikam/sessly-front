import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';

import apiClient from '../api/client';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export type PushRegistration =
  | { ok: true; token: string }
  | { ok: false; reason: 'web' | 'simulator' | 'denied' | 'missing-project' | 'error'; message: string };

export async function registerForPushNotificationsAsync(): Promise<string | null> {
  const result = await registerPush();
  return result.ok ? result.token : null;
}

export async function registerPush(): Promise<PushRegistration> {
  if (Platform.OS === 'web') {
    return {
      ok: false,
      reason: 'web',
      message: 'Powiadomienia przeglądarki są wyłączone. Przypomnienia o wizytach przychodzą w aplikacji iOS i Android.',
    };
  }
  if (!Device.isDevice) {
    return { ok: false, reason: 'simulator', message: 'Powiadomienia push działają na fizycznym telefonie.' };
  }

  try {
    const { status: existing } = await Notifications.getPermissionsAsync();
    let finalStatus = existing;
    if (existing !== 'granted') {
      const requested = await Notifications.requestPermissionsAsync();
      finalStatus = requested.status;
    }
    if (finalStatus !== 'granted') {
      return {
        ok: false,
        reason: 'denied',
        message: 'Powiadomienia są wyłączone. Włącz je w ustawieniach systemu, żeby dostawać przypomnienia o wizytach.',
      };
    }

    const projectId =
      process.env.EXPO_PUBLIC_EAS_PROJECT_ID ||
      Constants.expoConfig?.extra?.eas?.projectId ||
      Constants.easConfig?.projectId;

    if (!projectId) {
      return {
        ok: false,
        reason: 'missing-project',
        message: 'Ten build nie ma identyfikatora projektu powiadomień (EAS).',
      };
    }

    const tokenResponse = await Notifications.getExpoPushTokenAsync({ projectId });
    return { ok: true, token: tokenResponse.data };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Nie udało się włączyć powiadomień.';
    return { ok: false, reason: 'error', message };
  }
}

export async function syncPushTokenWithBackend(): Promise<PushRegistration> {
  const result = await registerPush();
  if (!result.ok) return result;
  try {
    await apiClient.post('/users/push-token/', {
      token: result.token,
      platform: Platform.OS === 'ios' ? 'ios' : 'android',
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Nie udało się zapisać tokenu powiadomień.';
    return { ok: false, reason: 'error', message };
  }
  return result;
}

export function subscribeToNotificationOpens(
  onOpen: (data: Record<string, unknown>) => void,
): () => void {
  if (Platform.OS === 'web') return () => undefined;
  const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
    const data = response.notification.request.content.data;
    onOpen((data && typeof data === 'object' ? data : {}) as Record<string, unknown>);
  });
  return () => subscription.remove();
}
