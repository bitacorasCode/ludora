'use client';

import { EVENT_PING_INTERVAL_MS, EVENT_TYPE } from '@ludora/contracts/events';
import { useEffect, useEffectEvent, useState } from 'react';

import { useProtectedRequest } from '@/hooks';
import { OPERATION_STATUS } from '@/lib/actions';
import { MILLISECONDS_PER_SECOND } from '@/lib/time';

import { connectRoomEvents } from '../actions';
import type { RoomViewer } from '../schema';

const RECONNECT_MIN_DELAY_MS = 2 * MILLISECONDS_PER_SECOND;
const RECONNECT_MAX_DELAY_MS = 60 * MILLISECONDS_PER_SECOND;
// One missed ping plus network delay. A connection lost without being closed, such as when
// the network drops, fires no error for minutes, so silence is the only sign of it.
const STREAM_SILENCE_TIMEOUT_MS = 2 * EVENT_PING_INTERVAL_MS + 10 * MILLISECONDS_PER_SECOND;

type RoomEventsOptions = {
  roomId: string;
  viewer: RoomViewer;
  /** Runs on every room or match update and after each (re)connection, when updates may have been missed. */
  onChange: () => void;
};

/** Returns whether the stream is connected, so polling can slow down while it delivers updates. */
export function useRoomEvents({ roomId, viewer: { memberId, isGuest }, onChange }: RoomEventsOptions) {
  const { execute } = useProtectedRequest();
  const notifyChange = useEffectEvent(onChange);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    let source: EventSource | undefined;
    let retryTimer: number | undefined;
    let silenceTimer: number | undefined;
    let retryDelayMs = RECONNECT_MIN_DELAY_MS;
    let isStopped = false;
    // Only the latest connection attempt may open a stream, so a reconnection never leaves two open.
    let attempt = 0;

    function watchForSilence(stream: EventSource) {
      window.clearTimeout(silenceTimer);
      silenceTimer = window.setTimeout(() => {
        setIsConnected(false);
        stream.close();
        scheduleReconnect();
      }, STREAM_SILENCE_TIMEOUT_MS);
    }

    function scheduleReconnect() {
      retryTimer = window.setTimeout(() => { void connect(); }, retryDelayMs);
      retryDelayMs = Math.min(retryDelayMs * 2, RECONNECT_MAX_DELAY_MS);
    }

    async function connect() {
      const currentAttempt = ++attempt;
      const result = await execute(() => connectRoomEvents(roomId, { memberId, isGuest })).catch(() => undefined);
      if (isStopped || currentAttempt !== attempt) return;
      if (result?.status !== OPERATION_STATUS.success) {
        scheduleReconnect();
        return;
      }

      const stream = new EventSource(result.data.url);
      source = stream;
      stream.addEventListener('open', () => {
        retryDelayMs = RECONNECT_MIN_DELAY_MS;
        setIsConnected(true);
        watchForSilence(stream);
        notifyChange();
      });
      stream.addEventListener(EVENT_TYPE.ping, () => watchForSilence(stream));
      for (const type of [EVENT_TYPE.roomUpdated, EVENT_TYPE.matchUpdated]) {
        stream.addEventListener(type, () => {
          watchForSilence(stream);
          notifyChange();
        });
      }
      // The browser retries dropped connections on its own; a closed stream means the server
      // refused it, for example because the ticket expired, so it needs a new URL.
      stream.addEventListener('error', () => {
        setIsConnected(false);
        if (stream.readyState !== EventSource.CLOSED) return;

        window.clearTimeout(silenceTimer);
        stream.close();
        scheduleReconnect();
      });
    }

    // A stream that survives a network drop reports no error and may have missed updates, so it
    // reopens as soon as the browser is back online instead of waiting for the silence timeout.
    function reconnectNow() {
      window.clearTimeout(retryTimer);
      window.clearTimeout(silenceTimer);
      source?.close();
      setIsConnected(false);
      retryDelayMs = RECONNECT_MIN_DELAY_MS;
      void connect();
    }

    void connect();
    window.addEventListener('online', reconnectNow);

    return () => {
      isStopped = true;
      window.removeEventListener('online', reconnectNow);
      window.clearTimeout(retryTimer);
      window.clearTimeout(silenceTimer);
      source?.close();
      setIsConnected(false);
    };
  }, [execute, isGuest, memberId, roomId]);

  return isConnected;
}
