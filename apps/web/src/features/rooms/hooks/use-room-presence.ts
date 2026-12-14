'use client';

import { useEffect } from 'react';

import { useProtectedRequest } from '@/hooks';
import { OPERATION_STATUS } from '@/lib/actions';
import { HTTP_STATUS } from '@/lib/api/constants';
import { MILLISECONDS_PER_SECOND } from '@/lib/time';

import { sendRoomPresence } from '../client/send-room-presence';
import type { RoomViewer } from '../schema';

const ROOM_PRESENCE_INTERVAL_MS = 30 * MILLISECONDS_PER_SECOND;

type RoomPresenceOptions = {
  roomId: string;
  viewer: RoomViewer;
  isEnabled: boolean;
};

/** The event stream keeps the player connected; this heartbeat only covers the time it is down. */
export function useRoomPresence({ roomId, viewer: { memberId, isGuest }, isEnabled }: RoomPresenceOptions) {
  const { execute } = useProtectedRequest();

  useEffect(() => {
    if (!isEnabled) return;

    const controller = new AbortController();
    const { signal } = controller;
    let timer: number | undefined;
    let inFlight = false;
    let retryAtMs = 0;

    function schedule(delayMs: number) {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => { void ping(); }, Math.max(delayMs, retryAtMs - Date.now()));
    }

    async function ping() {
      inFlight = true;
      const result = await execute(
        () => sendRoomPresence(roomId, { memberId, isGuest }, signal),
        { signal },
      ).catch(() => undefined);
      inFlight = false;

      if (signal.aborted || result === null) return;

      if (result?.status === OPERATION_STATUS.error) {
        const { statusCode, retryAfterSeconds } = result.error;

        if (statusCode === HTTP_STATUS.notFound) return;
        if (statusCode === HTTP_STATUS.tooManyRequests && retryAfterSeconds) {
          retryAtMs = Date.now() + retryAfterSeconds * MILLISECONDS_PER_SECOND;
        }
      }

      schedule(ROOM_PRESENCE_INTERVAL_MS);
    }

    function onVisibilityChange() {
      if (!inFlight && document.visibilityState === 'visible') schedule(0);
    }

    schedule(0);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [execute, isEnabled, isGuest, memberId, roomId]);
}
