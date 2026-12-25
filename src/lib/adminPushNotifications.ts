import { supabase } from './supabase';

const vapidPublicKey = import.meta.env.VITE_VAPID_PUBLIC_KEY?.trim() ?? '';

export function isAdminPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    window.isSecureContext &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

export function hasVapidPublicKey(): boolean {
  return Boolean(vapidPublicKey);
}

function decodeVapidPublicKey(value: string): ArrayBuffer {
  const padded = value + '='.repeat((4 - (value.length % 4)) % 4);
  const base64 = padded.replace(/-/g, '+').replace(/_/g, '/');
  const raw = window.atob(base64);
  const bytes = new Uint8Array(raw.length);

  for (let index = 0; index < raw.length; index += 1) {
    bytes[index] = raw.charCodeAt(index);
  }

  return bytes.buffer;
}

export async function hasAdminPushSubscription(userId: string): Promise<boolean> {
  if (!isAdminPushSupported() || Notification.permission !== 'granted' || !supabase) {
    return false;
  }

  const registration = await navigator.serviceWorker.getRegistration('/');
  const subscription = await registration?.pushManager.getSubscription();
  if (!subscription) return false;

  const { data, error } = await supabase
    .from('admin_push_subscriptions')
    .select('endpoint')
    .eq('user_id', userId)
    .eq('endpoint', subscription.endpoint)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  return Boolean(data);
}

export async function enableAdminPushNotifications(userId: string): Promise<void> {
  if (!supabase) {
    throw new Error('Supabase is not configured.');
  }
  if (!isAdminPushSupported()) {
    throw new Error('Push notifications require a supported browser and a secure connection.');
  }
  if (!vapidPublicKey) {
    throw new Error('Push notifications are not configured. Set VITE_VAPID_PUBLIC_KEY and rebuild the app.');
  }

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    throw new Error(
      permission === 'denied'
        ? 'Notifications are blocked for this site. Allow them in browser settings, then try again.'
        : 'Notification permission was not granted.',
    );
  }

  await navigator.serviceWorker.register('/sw.js', { scope: '/' });
  const registration = await navigator.serviceWorker.ready;
  const subscription =
    (await registration.pushManager.getSubscription()) ??
    (await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: decodeVapidPublicKey(vapidPublicKey),
    }));

  const { error } = await supabase.from('admin_push_subscriptions').upsert(
    {
      user_id: userId,
      endpoint: subscription.endpoint,
      subscription: subscription.toJSON(),
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,endpoint' },
  );

  if (error) {
    throw new Error(
      `The browser subscription was created, but it could not be saved in Supabase: ${error.message}`,
    );
  }
}

export async function disableAdminPushNotifications(userId: string): Promise<void> {
  if (!supabase) {
    throw new Error('Supabase is not configured.');
  }
  if (!('serviceWorker' in navigator)) return;

  const registration = await navigator.serviceWorker.getRegistration('/');
  const subscription = await registration?.pushManager.getSubscription();
  if (!subscription) return;

  const { error } = await supabase
    .from('admin_push_subscriptions')
    .delete()
    .eq('user_id', userId)
    .eq('endpoint', subscription.endpoint);

  if (error) {
    throw new Error(error.message);
  }

  const unsubscribed = await subscription.unsubscribe();
  if (!unsubscribed) {
    throw new Error('The saved subscription was removed, but this browser did not unsubscribe successfully.');
  }
}
