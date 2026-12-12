import { createLocalStorageStore } from '@/lib/storage';

export const TURN_NOTIFICATIONS = {
  unsupported: 'unsupported',
  blocked: 'blocked',
  off: 'off',
  on: 'on',
} as const;

export type TurnNotificationsStatus = (typeof TURN_NOTIFICATIONS)[keyof typeof TURN_NOTIFICATIONS];

const ENABLED_VALUE = 'true';
// Replaces the previous turn notice instead of stacking one per turn.
const TURN_NOTIFICATION_TAG = 'ludora:turn';
const TURN_NOTIFICATION_ICON = '/branding/favicon-light.svg';

// Off until the player turns them on, because the browser asks for permission first.
const enabledStore = createLocalStorageStore('ludora:turn-notifications');

export function getTurnNotificationsStatus(): TurnNotificationsStatus {
  if (!('Notification' in window)) return TURN_NOTIFICATIONS.unsupported;
  if (Notification.permission === 'denied') return TURN_NOTIFICATIONS.blocked;

  const isEnabled = Notification.permission === 'granted' && enabledStore.getSnapshot() === ENABLED_VALUE;
  return isEnabled ? TURN_NOTIFICATIONS.on : TURN_NOTIFICATIONS.off;
}

export const subscribeToTurnNotifications = enabledStore.subscribe;

/** Asks for permission when the browser has not been asked yet, so call it from a user gesture. */
export async function enableTurnNotifications() {
  const permission = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission;
  if (permission === 'granted') enabledStore.set(ENABLED_VALUE);
  // Removing also tells subscribers to read the refused permission.
  else enabledStore.remove();
}

export function disableTurnNotifications() {
  enabledStore.remove();
}

/** Returns null when notifications are off or the browser only shows them from a service worker, as Android does. */
export function showTurnNotification(title: string, body: string) {
  if (getTurnNotificationsStatus() !== TURN_NOTIFICATIONS.on) return null;

  try {
    const notification = new Notification(title, { body, tag: TURN_NOTIFICATION_TAG, icon: TURN_NOTIFICATION_ICON });
    notification.addEventListener('click', () => {
      window.focus();
      notification.close();
    });
    return notification;
  } catch {
    return null;
  }
}
