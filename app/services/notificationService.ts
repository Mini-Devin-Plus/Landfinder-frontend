import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import { api } from './api';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export async function registerPushToken(sessionToken: string): Promise<void> {
  // Push tokens only work on physical devices
  if (!Device.isDevice || Platform.OS === 'web') return;

  try {
    const { status: existing } = await Notifications.getPermissionsAsync();
    let finalStatus = existing;
    if (existing !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== 'granted') return;

    const tokenData = await Notifications.getExpoPushTokenAsync({
      projectId: 'e72a7a6f-b6a6-47e3-82e7-9be5a5be14ee',
    });
    await api.post('/notifications/register-token', { token: tokenData.data, platform: 'expo' }, sessionToken);
  } catch (err) {
    console.warn('[Notifications] Token registration failed:', err);
  }
}

export async function getNotifications(sessionToken: string) {
  return api.get<{ notifications: any[]; unreadCount: number }>('/notifications', sessionToken);
}

export async function markRead(id: string, sessionToken: string) {
  return api.patch<{ success: boolean }>(`/notifications/${id}/read`, {}, sessionToken);
}

export async function markAllRead(sessionToken: string) {
  return api.patch<{ success: boolean }>('/notifications/read-all', {}, sessionToken);
}
