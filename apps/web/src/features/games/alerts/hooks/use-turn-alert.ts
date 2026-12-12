'use client';

import type { GameId } from '@ludora/contracts/games';
import { useTranslations } from 'next-intl';
import { useEffect, useEffectEvent, useRef } from 'react';

import { showTurnNotification } from '../turn-notifications';

/**
 * Calls the player back when their turn starts while the page is hidden: the tab title shows it
 * until they return, and a system notification appears if they turned notifications on.
 * `turnKey` identifies each of the viewer's turns and is null while someone else plays.
 */
export function useTurnAlert(gameId: GameId, turnKey: string | null) {
  const t = useTranslations('TurnAlert');
  const games = useTranslations('Catalog.games');
  const previousTurnKey = useRef(turnKey);
  const notify = useEffectEvent(() => showTurnNotification(t('notificationTitle'), t('notificationBody', { game: games(`${gameId}.title`) })));
  const markTitle = useEffectEvent((title: string) => t('tabTitle', { title }));

  useEffect(() => {
    if (turnKey === previousTurnKey.current) return;

    previousTurnKey.current = turnKey;
    if (turnKey === null || document.visibilityState === 'visible') return;

    const notification = notify();
    return () => notification?.close();
  }, [turnKey]);

  useEffect(() => {
    if (turnKey === null) return;

    const pageTitle = document.title;
    const markedTitle = markTitle(pageTitle);
    function updateTitle() {
      document.title = document.visibilityState === 'hidden' ? markedTitle : pageTitle;
    }

    updateTitle();
    document.addEventListener('visibilitychange', updateTitle);
    return () => {
      document.removeEventListener('visibilitychange', updateTitle);
      document.title = pageTitle;
    };
  }, [turnKey]);
}
