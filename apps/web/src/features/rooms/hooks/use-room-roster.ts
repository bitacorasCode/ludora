'use client';

import { ROOM_ERROR_CODES } from '@ludora/contracts/rooms';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

import { APP_ROUTES, getRoomMatchPath } from '@/config/routes';
import { useProtectedRequest } from '@/hooks';
import { useRouter } from '@/i18n/navigation';
import { OPERATION_STATUS } from '@/lib/actions';
import { API_ERROR_CODES, HTTP_STATUS } from '@/lib/api/constants';
import { MILLISECONDS_PER_SECOND } from '@/lib/time';

import { loadRoomRoster } from '../client/load-room-roster';
import { isSameRoomDetails } from '../room-changes';
import type { RoomDetails } from '../schema';
import { useRoomEvents } from './use-room-events';
import { useRoomPresence } from './use-room-presence';

const LOBBY_POLL_INTERVAL_MS = 8 * MILLISECONDS_PER_SECOND;
const MATCH_POLL_INTERVAL_MS = 2 * MILLISECONDS_PER_SECOND;
// With the event stream connected, polling only covers updates the stream might miss.
const STREAM_POLL_INTERVAL_MS = 30 * MILLISECONDS_PER_SECOND;

type RosterUpdate = {
  initialRoster: RoomDetails;
  roster: RoomDetails;
};

export function useRoomRoster(roomId: string, initialRoster: RoomDetails): RoomDetails {
  const t = useTranslations('Rooms');
  const errors = useTranslations('Rooms.errors');
  const router = useRouter();
  const { execute } = useProtectedRequest();
  const [update, setUpdate] = useState<RosterUpdate | null>(null);
  const roster = update?.initialRoster === initialRoster ? update.roster : initialRoster;
  const refreshNow = useRef<() => void>(undefined);
  const fallbackPollIntervalMs = initialRoster.activeMatchId ? MATCH_POLL_INTERVAL_MS : LOBBY_POLL_INTERVAL_MS;
  const pollIntervalMs = useRef(fallbackPollIntervalMs);
  const wasStreamConnected = useRef(false);

  const isStreamConnected = useRoomEvents({
    roomId,
    viewer: roster.viewer,
    onChange: () => refreshNow.current?.(),
  });
  useRoomPresence({ roomId, viewer: roster.viewer, isEnabled: !isStreamConnected });

  useEffect(() => {
    pollIntervalMs.current = isStreamConnected ? STREAM_POLL_INTERVAL_MS : fallbackPollIntervalMs;
    // A dropped stream may have missed updates, and the next read restores the faster pace.
    if (wasStreamConnected.current && !isStreamConnected) refreshNow.current?.();
    wasStreamConnected.current = isStreamConnected;
  }, [fallbackPollIntervalMs, isStreamConnected]);

  useEffect(() => {
    let timer: number | undefined;
    let request: AbortController | undefined;
    let retryAtMs = 0;
    let isRefreshQueued = false;

    refreshNow.current = requestRefresh;

    function requestRefresh() {
      isRefreshQueued = true;
      schedule();
    }

    function stopPolling() {
      window.clearTimeout(timer);
      request?.abort();
      request = undefined;
    }

    function schedule(delayMs = pollIntervalMs.current) {
      window.clearTimeout(timer);
      if (request || (!isRefreshQueued && document.visibilityState !== 'visible')) return;

      const waitMs = Math.max(isRefreshQueued ? 0 : delayMs, retryAtMs - Date.now());
      if (waitMs > 0) {
        timer = window.setTimeout(() => schedule(0), waitMs);
        return;
      }

      void poll();
    }

    async function poll() {
      const wasRequested = isRefreshQueued;
      isRefreshQueued = false;

      const controller = new AbortController();
      const { signal } = controller;
      request = controller;
      const result = await execute(() => loadRoomRoster(roomId, signal), { signal })
        .catch(() => undefined);

      if (signal.aborted) return;
      request = undefined;
      if (result === null) return;

      if (result?.status === OPERATION_STATUS.success) {
        const roster = result.data;

        if (roster.activeMatchId && roster.activeMatchId !== initialRoster.activeMatchId) {
          router.replace(getRoomMatchPath(roomId, roster.activeMatchId));
          return;
        }

        // Keeping the current object when nothing changed spares the match screen a re-render.
        setUpdate((current) => {
          const known = current?.initialRoster === initialRoster ? current.roster : initialRoster;
          return isSameRoomDetails(known, roster) ? current : { initialRoster, roster };
        });
      }

      if (result?.status === OPERATION_STATUS.error) {
        const { errorCode, statusCode, retryAfterSeconds } = result.error;
        if (errorCode === ROOM_ERROR_CODES.inactive || errorCode === ROOM_ERROR_CODES.closed) {
          router.refresh();
          return;
        }
        if (errorCode === ROOM_ERROR_CODES.playerRemoved) {
          toast.error(errors(ROOM_ERROR_CODES.playerRemoved));
          router.replace(APP_ROUTES.games);
          return;
        }
        if (statusCode === HTTP_STATUS.notFound && errorCode !== API_ERROR_CODES.invalidResponse) {
          toast.error(t('unavailable'));
          router.replace(APP_ROUTES.games);
          return;
        }
        if (statusCode === HTTP_STATUS.tooManyRequests && retryAfterSeconds) {
          retryAtMs = Date.now() + retryAfterSeconds * MILLISECONDS_PER_SECOND;
          // A refused event-driven read must still retry if the tab is hidden.
          isRefreshQueued ||= wasRequested;
        }
      }

      schedule();
    }

    function onVisibilityChange() {
      if (document.visibilityState === 'visible') requestRefresh();
      else schedule();
    }

    schedule();
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      refreshNow.current = undefined;
      stopPolling();
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [errors, execute, initialRoster, roomId, router, t]);

  return roster;
}
