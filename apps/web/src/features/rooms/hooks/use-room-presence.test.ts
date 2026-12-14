import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { OPERATION_STATUS } from '@/lib/actions';
import { MILLISECONDS_PER_SECOND } from '@/lib/time';

import { sendRoomPresence } from '../client/send-room-presence';
import { useRoomPresence } from './use-room-presence';

vi.mock('@/hooks', () => {
  const execute = (operation: () => Promise<unknown>) => operation();
  return { useProtectedRequest: () => ({ execute }) };
});
vi.mock('../client/send-room-presence', () => ({ sendRoomPresence: vi.fn() }));

const HEARTBEAT_INTERVAL_MS = 30 * MILLISECONDS_PER_SECOND;
const roomId = 'test-room';
const viewer = { memberId: 'test-member', isGuest: false };

function renderPresence(isEnabled: boolean) {
  return renderHook((enabled: boolean) => useRoomPresence({ roomId, viewer, isEnabled: enabled }), { initialProps: isEnabled });
}

function advance(milliseconds: number) {
  return act(() => vi.advanceTimersByTimeAsync(milliseconds));
}

describe('useRoomPresence', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.mocked(sendRoomPresence).mockReset().mockResolvedValue({ status: OPERATION_STATUS.success, data: { accepted: true } });
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('sends nothing while the event stream keeps the player connected', async () => {
    renderPresence(false);

    await advance(2 * HEARTBEAT_INTERVAL_MS);
    expect(sendRoomPresence).not.toHaveBeenCalled();
  });

  it('sends a heartbeat at once and every 30 seconds while the stream is down, and stops when it returns', async () => {
    const { rerender } = renderPresence(true);

    await advance(0);
    expect(sendRoomPresence).toHaveBeenCalledExactlyOnceWith(roomId, viewer, expect.any(AbortSignal));
    await advance(HEARTBEAT_INTERVAL_MS);
    expect(sendRoomPresence).toHaveBeenCalledTimes(2);

    rerender(false);
    await advance(2 * HEARTBEAT_INTERVAL_MS);
    expect(sendRoomPresence).toHaveBeenCalledTimes(2);
  });
});
