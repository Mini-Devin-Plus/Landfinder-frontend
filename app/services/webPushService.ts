import { api } from './api';

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = atob(base64);
  return Uint8Array.from([...rawData].map((c) => c.charCodeAt(0)));
}

export async function registerWebPush(sessionToken: string): Promise<void> {
  // Only runs in browser with service worker support
  if (typeof window === 'undefined') return;
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) return;

  try {
    // Register service worker
    const registration = await navigator.serviceWorker.register('/sw.js');
    await navigator.serviceWorker.ready;

    // Check existing subscription first
    const existing = await registration.pushManager.getSubscription();
    if (existing) {
      // Already subscribed — re-register token in case it changed
      await api.post('/notifications/register-token', {
        token: JSON.stringify(existing.toJSON()),
        platform: 'web',
      }, sessionToken);
      return;
    }

    // Request permission
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') return;

    // Fetch VAPID public key from backend
    const { publicKey } = await api.get<{ publicKey: string }>('/notifications/vapid-public-key');
    if (!publicKey) return;

    // Subscribe
    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey),
    });

    // Send subscription to backend
    await api.post('/notifications/register-token', {
      token: JSON.stringify(subscription.toJSON()),
      platform: 'web',
    }, sessionToken);
  } catch (err) {
    console.warn('[WebPush] Registration failed:', err);
  }
}
