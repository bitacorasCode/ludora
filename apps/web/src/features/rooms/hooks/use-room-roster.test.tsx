import { DEFEND_THE_ATTACK_GAME_ID } from '@ludora/contracts/games';
import { act, cleanup, renderHook } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { OPERATION_STATUS } from '@/lib/actions';
import { MILLISECONDS_PER_SECOND } from '@/lib/time';
import messages from '@/messages/es.json';

import { createMatchView, VIEWER } from '../../../../test/fixtures/defend-the-attack';
import { setPageVisibility } from '../../../../test/fixtures/page-visibility';
import { loadRoomRoster } from '../client/load-room-roster';
import type { ActiveRoomMatch } from '../schema';
import { useRoomEvents } from './use-room-events';
import { useRoomPresence } from './use-room-presence';
import { useRoomRoster } from './use-room-roster';

vi.mock('@/hooks', () => {
  const execute = (operation: () => Promise<unknown>) => operation();
  return { useProtectedRequest: () => ({ execute }) };
});
vi.mock('@/i18n/navigation', () => {
  const router = { replace: vi.fn(), refresh: vi.fn() };
  return { useRouter: () => router };
});
vi.mock('../client/load-room-roster', () => ({ loadRoomRoster: vi.fn() }));
vi.mock('./use-room-events', () => ({ useRoomEvents: vi.fn() }));
vi.mock('./use-room-presence', () => ({ useRoomPresence: vi.fn() }));

const LOBBY_POLL_MS = 8 * MILLISECONDS_PER_SECOND;
const MATCH_POLL_MS = 2 * MILLISECONDS_PER_SECOND;
const STREAM_POLL_MS = 30 * MILLISECONDS_PER_SECOND;
const roomId = 'test-room';
const initialRoom: ActiveRoomMatch<typeof DEFEND_THE_ATTACK_GAME_ID> = {
  activeMatchId: 'test-match',
  capacity: 6,
  inviteCode: null,
  match: { gameId: DEFEND_THE_ATTACK_GAME_ID, state: createMatchView() },
  members: [],
  selectedGameId: DEFEND_THE_ATTACK_GAME_ID,
  viewer: { memberId: VIEWER, isGuest: false },
};

function Wrapper({ children }: { children: ReactNode }) {
  return <NextIntlClientProvider locale='es' messages={messages}>{children}</NextIntlClientProvider>;
}

function advance(milliseconds: number) {
  return act(() => vi.advanceTimersByTimeAsync(milliseconds));
}

function renderRoster() {
  return renderHook(() => useRoomRoster(roomId, initialRoom), { wrapper: Wrapper });
}

function announceUpdate() {
  const options = vi.mocked(useRoomEvents).mock.lastCall?.[0];
  if (!options) throw new Error('Expected the match stream to be subscribed.');
  options.onChange();
}

describe('useRoomRoster', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    setPageVisibility('visible');
    vi.mocked(useRoomEvents).mockReset().mockReturnValue(true);
    vi.mocked(loadRoomRoster).mockReset().mockResolvedValue({ status: OPERATION_STATUS.success, data: initialRoom });
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('polls at 30 seconds with a stream and catches up immediately before falling back to 2 seconds', async () => {
    const { rerender } = renderRoster();
    await advance(STREAM_POLL_MS - 1);
    expect(loadRoomRoster).not.toHaveBeenCalled();
    await advance(1);
    expect(loadRoomRoster).toHaveBeenCalledTimes(1);

    vi.mocked(useRoomEvents).mockReturnValue(false);
    await act(async () => rerender());
    expect(loadRoomRoster).toHaveBeenCalledTimes(2);

    await advance(MATCH_POLL_MS - 1);
    expect(loadRoomRoster).toHaveBeenCalledTimes(2);
    await advance(1);
    expect(loadRoomRoster).toHaveBeenCalledTimes(3);
  });

  it('sends the presence heartbeat only while the stream is down', async () => {
    const { rerender } = renderRoster();
    expect(vi.mocked(useRoomPresence).mock.lastCall?.[0]).toMatchObject({ roomId, isEnabled: false });

    vi.mocked(useRoomEvents).mockReturnValue(false);
    await act(async () => rerender());
    expect(vi.mocked(useRoomPresence).mock.lastCall?.[0]).toMatchObject({ roomId, isEnabled: true });
  });

  it('polls the lobby every 8 seconds without a stream and every 30 seconds with one', async () => {
    const lobby = { ...initialRoom, activeMatchId: null, match: null };
    vi.mocked(loadRoomRoster).mockResolvedValue({ status: OPERATION_STATUS.success, data: lobby });
    vi.mocked(useRoomEvents).mockReturnValue(false);
    const { rerender } = renderHook(() => useRoomRoster(roomId, lobby), { wrapper: Wrapper });

    await advance(LOBBY_POLL_MS);
    expect(loadRoomRoster).toHaveBeenCalledOnce();

    // The read already scheduled keeps its delay; the next one waits for the stream pace.
    vi.mocked(useRoomEvents).mockReturnValue(true);
    await act(async () => rerender());
    await advance(LOBBY_POLL_MS);
    expect(loadRoomRoster).toHaveBeenCalledTimes(2);
    await advance(STREAM_POLL_MS - 1);
    expect(loadRoomRoster).toHaveBeenCalledTimes(2);
    await advance(1);
    expect(loadRoomRoster).toHaveBeenCalledTimes(3);
  });

  it('reads on a stream update while the tab is hidden and applies the new match revision', async () => {
    setPageVisibility('hidden');
    const state = createMatchView({ revision: initialRoom.match.state.revision + 1 });
    const newerRoom = { ...initialRoom, match: { ...initialRoom.match, state } };
    vi.mocked(loadRoomRoster).mockResolvedValueOnce({ status: OPERATION_STATUS.success, data: newerRoom });
    const { result } = renderRoster();

    await advance(STREAM_POLL_MS);
    expect(loadRoomRoster).not.toHaveBeenCalled();
    await act(async () => announceUpdate());

    expect(loadRoomRoster).toHaveBeenCalledExactlyOnceWith(roomId, expect.any(AbortSignal));
    expect(result.current).toBe(newerRoom);
  });

  it('coalesces updates that arrive during an active read into one follow-up', async () => {
    const firstRead = Promise.withResolvers<Awaited<ReturnType<typeof loadRoomRoster>>>();
    vi.mocked(loadRoomRoster).mockReturnValueOnce(firstRead.promise);
    renderRoster();

    act(() => {
      announceUpdate();
      announceUpdate();
      announceUpdate();
    });
    expect(loadRoomRoster).toHaveBeenCalledOnce();

    await act(async () => firstRead.resolve({ status: OPERATION_STATUS.success, data: initialRoom }));
    await advance(0);
    expect(loadRoomRoster).toHaveBeenCalledTimes(2);
    await advance(STREAM_POLL_MS - 1);
    expect(loadRoomRoster).toHaveBeenCalledTimes(2);
  });

  it('keeps a read in flight when the tab is hidden and runs the update it queued', async () => {
    const firstRead = Promise.withResolvers<Awaited<ReturnType<typeof loadRoomRoster>>>();
    vi.mocked(loadRoomRoster).mockReturnValueOnce(firstRead.promise);
    renderRoster();
    await advance(STREAM_POLL_MS);
    const signal = vi.mocked(loadRoomRoster).mock.calls[0][1];

    act(() => setPageVisibility('hidden'));
    await act(async () => announceUpdate());
    expect(signal.aborted).toBe(false);
    expect(loadRoomRoster).toHaveBeenCalledOnce();

    await act(async () => firstRead.resolve({ status: OPERATION_STATUS.success, data: initialRoom }));
    await advance(0);
    expect(loadRoomRoster).toHaveBeenCalledTimes(2);
  });

  it('reads once more after returning to the tab while a read is in flight', async () => {
    const firstRead = Promise.withResolvers<Awaited<ReturnType<typeof loadRoomRoster>>>();
    vi.mocked(loadRoomRoster).mockReturnValueOnce(firstRead.promise);
    renderRoster();
    await advance(STREAM_POLL_MS);

    act(() => setPageVisibility('hidden'));
    act(() => setPageVisibility('visible'));
    expect(loadRoomRoster).toHaveBeenCalledOnce();

    await act(async () => firstRead.resolve({ status: OPERATION_STATUS.success, data: initialRoom }));
    await advance(0);
    expect(loadRoomRoster).toHaveBeenCalledTimes(2);
  });
});
