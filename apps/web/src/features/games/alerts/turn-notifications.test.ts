import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { mockNotification } from '../../../../test/fixtures/notification';
import {
  disableTurnNotifications, enableTurnNotifications, getTurnNotificationsStatus, showTurnNotification, TURN_NOTIFICATIONS,
} from './turn-notifications';

describe('turn notifications', () => {
  beforeEach(() => localStorage.clear());

  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it('reports unsupported when the browser has no Notification constructor', () => {
    vi.stubGlobal('Notification', undefined);
    Reflect.deleteProperty(window, 'Notification');

    expect(getTurnNotificationsStatus()).toBe(TURN_NOTIFICATIONS.unsupported);
    expect(showTurnNotification('Your turn', 'Play now')).toBeNull();
  });

  it('reports blocked if the browser denies permission even after the user enabled notifications', async () => {
    const { Notification, show } = mockNotification('granted');
    await enableTurnNotifications();
    Notification.permission = 'denied';

    expect(getTurnNotificationsStatus()).toBe(TURN_NOTIFICATIONS.blocked);
    expect(showTurnNotification('Your turn', 'Play now')).toBeNull();
    expect(show).not.toHaveBeenCalled();
  });

  it('keeps notifications off until the user enables them, even with browser permission', () => {
    mockNotification('granted');

    expect(getTurnNotificationsStatus()).toBe(TURN_NOTIFICATIONS.off);
  });

  it('requests permission on enable and can turn notifications off again', async () => {
    const { Notification, show } = mockNotification('default');
    Notification.requestPermission.mockImplementationOnce(async () => {
      Notification.permission = 'granted';
      return Notification.permission;
    });

    await enableTurnNotifications();

    expect(Notification.requestPermission).toHaveBeenCalledOnce();
    expect(getTurnNotificationsStatus()).toBe(TURN_NOTIFICATIONS.on);
    expect(showTurnNotification('Your turn', 'Play now')).toBeInstanceOf(Notification);
    expect(show).toHaveBeenCalledExactlyOnceWith('Your turn', expect.objectContaining({
      body: 'Play now', tag: 'ludora:turn',
    }));

    disableTurnNotifications();
    expect(getTurnNotificationsStatus()).toBe(TURN_NOTIFICATIONS.off);
    expect(showTurnNotification('Your turn', 'Play now')).toBeNull();
  });
});
