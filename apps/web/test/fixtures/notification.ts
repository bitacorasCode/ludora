import { vi } from 'vitest';

export function mockNotification(initialPermission: NotificationPermission) {
  const show = vi.fn<(title: string, options?: NotificationOptions) => void>();
  const close = vi.fn();

  class MockNotification extends EventTarget {
    static permission = initialPermission;
    static requestPermission = vi.fn<() => Promise<NotificationPermission>>();
    close = close;

    constructor(title: string, options?: NotificationOptions) {
      super();
      show(title, options);
    }
  }

  vi.stubGlobal('Notification', MockNotification);
  return { show, close, Notification: MockNotification };
}
