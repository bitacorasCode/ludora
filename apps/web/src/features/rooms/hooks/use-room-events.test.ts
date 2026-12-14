import { EVENT_PING_INTERVAL_MS, EVENT_TYPE } from '@ludora/contracts/events';
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { OPERATION_STATUS } from '@/lib/actions';
import { MILLISECONDS_PER_SECOND } from '@/lib/time';

import { VIEWER } from '../../../../test/fixtures/defend-the-attack';
import { connectRoomEvents } from '../actions';
import { useRoomEvents } from './use-room-events';

vi.mock('@/hooks', () => {
  const execute = (operation: () => Promise<unknown>) => operation();
  return { useProtectedRequest: () => ({ execute }) };
});
vi.mock('../actions', () => ({ connectRoomEvents: vi.fn() }));

const RETRY_DELAY_MS = 2 * MILLISECONDS_PER_SECOND;
const SILENCE_TIMEOUT_MS = 60 * MILLISECONDS_PER_SECOND;
const firstUrl = 'https://api.ludora.example/events?ticket=first';
const renewedUrl = 'https://api.ludora.example/events?ticket=renewed';
const viewer = { memberId: VIEWER, isGuest: true };
const roomId = 'test-room';
const sources: MockEventSource[] = [];

class MockEventSource extends EventTarget {
  static readonly CONNECTING = 0;
  static readonly OPEN = 1;
  static readonly CLOSED = 2;
  readyState: number = MockEventSource.CONNECTING;
  close = vi.fn(() => { this.readyState = MockEventSource.CLOSED; });

  constructor(readonly url: string) {
    super();
    sources.push(this);
  }

  open() {
    this.readyState = MockEventSource.OPEN;
    this.dispatchEvent(new Event('open'));
  }

  fail(readyState: number) {
    this.readyState = readyState;
    this.dispatchEvent(new Event('error'));
  }
}

function advance(milliseconds: number) {
  return act(() => vi.advanceTimersByTimeAsync(milliseconds));
}

async function renderEvents() {
  const onChange = vi.fn();
  const hook = renderHook(() => useRoomEvents({ roomId, viewer, onChange }));
  await advance(0);
  return { ...hook, onChange, source: sources[0] };
}

describe('useRoomEvents', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('EventSource', MockEventSource);
    sources.length = 0;
    vi.mocked(connectRoomEvents).mockReset().mockResolvedValue({
      status: OPERATION_STATUS.success, data: { url: firstUrl },
    });
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('uses the browser reconnect on a dropped stream and reads on open and match updates', async () => {
    const { result, onChange, source, unmount } = await renderEvents();
    expect(connectRoomEvents).toHaveBeenCalledExactlyOnceWith(roomId, viewer);
    expect(result.current).toBe(false);

    act(() => source.open());
    expect(result.current).toBe(true);
    expect(onChange).toHaveBeenCalledTimes(1);
    act(() => { source.dispatchEvent(new Event(EVENT_TYPE.ping)); });
    expect(onChange).toHaveBeenCalledTimes(1);
    act(() => { source.dispatchEvent(new Event(EVENT_TYPE.matchUpdated)); });
    expect(onChange).toHaveBeenCalledTimes(2);
    act(() => { source.dispatchEvent(new Event(EVENT_TYPE.roomUpdated)); });
    expect(onChange).toHaveBeenCalledTimes(3);

    act(() => source.fail(MockEventSource.CONNECTING));
    expect(result.current).toBe(false);
    await advance(RETRY_DELAY_MS);
    expect(connectRoomEvents).toHaveBeenCalledOnce();
    expect(source.close).not.toHaveBeenCalled();

    act(() => source.open());
    expect(result.current).toBe(true);
    expect(onChange).toHaveBeenCalledTimes(4);
    unmount();
    expect(source.close).toHaveBeenCalledOnce();
  });

  it('requests a new URL after the browser reports a closed stream', async () => {
    const { result, source } = await renderEvents();
    act(() => source.open());
    vi.mocked(connectRoomEvents).mockResolvedValueOnce({
      status: OPERATION_STATUS.success, data: { url: renewedUrl },
    });

    act(() => source.fail(MockEventSource.CLOSED));
    expect(result.current).toBe(false);
    expect(source.close).toHaveBeenCalledOnce();

    await advance(RETRY_DELAY_MS);
    expect(connectRoomEvents).toHaveBeenCalledTimes(2);
    expect(sources.map(({ url }) => url)).toEqual([firstUrl, renewedUrl]);
    act(() => sources[1].open());
    expect(result.current).toBe(true);
  });

  it('resets the silence watchdog on a ping and replaces a stream that stops responding', async () => {
    const { result, source } = await renderEvents();
    act(() => source.open());
    await advance(EVENT_PING_INTERVAL_MS);
    act(() => { source.dispatchEvent(new Event(EVENT_TYPE.ping)); });

    await advance(SILENCE_TIMEOUT_MS - 1);
    expect(result.current).toBe(true);
    expect(source.close).not.toHaveBeenCalled();
    await advance(1);
    expect(result.current).toBe(false);
    expect(source.close).toHaveBeenCalledOnce();

    await advance(RETRY_DELAY_MS);
    expect(sources).toHaveLength(2);
  });

  it('backs off when obtaining a stream URL fails', async () => {
    vi.mocked(connectRoomEvents)
      .mockRejectedValueOnce(new Error('temporarily offline'))
      .mockRejectedValueOnce(new Error('still offline'));
    await renderEvents();

    await advance(RETRY_DELAY_MS - 1);
    expect(connectRoomEvents).toHaveBeenCalledTimes(1);
    await advance(1);
    expect(connectRoomEvents).toHaveBeenCalledTimes(2);
    expect(sources).toHaveLength(0);

    await advance(2 * RETRY_DELAY_MS);
    expect(connectRoomEvents).toHaveBeenCalledTimes(3);
    expect(sources).toHaveLength(1);
  });
});
