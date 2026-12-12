'use client';

import { useSyncExternalStore } from 'react';

import {
  disableTurnNotifications,
  enableTurnNotifications,
  getTurnNotificationsStatus,
  subscribeToTurnNotifications,
  TURN_NOTIFICATIONS,
} from '../turn-notifications';

const getServerStatus = () => TURN_NOTIFICATIONS.off;

export function useTurnNotifications() {
  const status = useSyncExternalStore(subscribeToTurnNotifications, getTurnNotificationsStatus, getServerStatus);

  function toggleTurnNotifications(isOn: boolean) {
    return isOn ? enableTurnNotifications() : disableTurnNotifications();
  }

  return { status, toggleTurnNotifications };
}
