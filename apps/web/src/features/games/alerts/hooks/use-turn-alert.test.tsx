import { DEFEND_THE_ATTACK_GAME_ID } from '@ludora/contracts/games';
import { act, cleanup, renderHook } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import messages from '@/messages/es.json';

import { mockNotification } from '../../../../../test/fixtures/notification';
import { setPageVisibility } from '../../../../../test/fixtures/page-visibility';
import { enableTurnNotifications } from '../turn-notifications';
import { useTurnAlert } from './use-turn-alert';

const title = messages.Catalog.games[DEFEND_THE_ATTACK_GAME_ID].title;
const tabTitle = messages.TurnAlert.tabTitle.replace('{title}', title);
const firstTurn = 'turns:2';

function Wrapper({ children }: { children: ReactNode }) {
  return <NextIntlClientProvider locale='es' messages={messages}>{children}</NextIntlClientProvider>;
}

function renderAlert(turnKey: string | null) {
  return renderHook(({ turn }) => useTurnAlert(DEFEND_THE_ATTACK_GAME_ID, turn), {
    initialProps: { turn: turnKey }, wrapper: Wrapper,
  });
}

describe('useTurnAlert', () => {
  beforeEach(() => {
    localStorage.clear();
    document.title = title;
    setPageVisibility('visible');
  });

  afterEach(() => {
    cleanup();
    document.title = '';
    localStorage.clear();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('marks the hidden tab and sends one localized notification for the new turn', async () => {
    const { show, close } = mockNotification('granted');
    await enableTurnNotifications();
    setPageVisibility('hidden');
    const { rerender } = renderAlert(null);

    rerender({ turn: firstTurn });
    expect(document.title).toBe(tabTitle);
    expect(show).toHaveBeenCalledExactlyOnceWith(
      messages.TurnAlert.notificationTitle,
      expect.objectContaining({
        body: messages.TurnAlert.notificationBody.replace('{game}', title),
        tag: 'ludora:turn',
      }),
    );
    rerender({ turn: firstTurn });
    expect(show).toHaveBeenCalledOnce();

    act(() => setPageVisibility('visible'));
    expect(document.title).toBe(title);
    rerender({ turn: null });
    expect(close).toHaveBeenCalledOnce();
  });

  it('does not announce a turn that was already active when the match loaded', async () => {
    const { show } = mockNotification('granted');
    await enableTurnNotifications();
    setPageVisibility('hidden');
    const { unmount } = renderAlert(firstTurn);

    expect(show).not.toHaveBeenCalled();
    expect(document.title).toBe(tabTitle);
    unmount();
    expect(document.title).toBe(title);
  });

  it('does not notify when a turn starts in the visible tab', async () => {
    const { show } = mockNotification('granted');
    await enableTurnNotifications();
    const { rerender } = renderAlert(null);

    rerender({ turn: firstTurn });
    expect(show).not.toHaveBeenCalled();
    expect(document.title).toBe(title);
  });
});
