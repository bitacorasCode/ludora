'use client';

import { THOUSAND_GAME_ID } from '@ludora/contracts/games';
import type { ThousandDrawSource, ThousandMatchView } from '@ludora/contracts/games/thousand';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { useRoomRoster } from '@/features/rooms/hooks/use-room-roster';
import { useProtectedSubmission } from '@/hooks';
import type { ActionResult } from '@/lib/actions';

import {
  addToThousandMeld,
  discardThousandCard,
  drawForFirstPlayer,
  drawThousandCards,
  layDownInitialThousandMeld,
  layDownThousandGroup,
} from '../actions';
import { getThousandPendingState, type PendingThousandMove, THOUSAND_MOVE } from '../moves';
import { getThousandTurnState } from '../turn-state';
import type { ThousandRoom } from '../types';

/**
 * Keeps the polled match in sync with the viewer's own moves and submits one move at a
 * time. Each move takes the callback to run once the server accepts it.
 */
export function useThousandMatch(roomId: string, initialRoom: ThousandRoom) {
  const t = useTranslations('Thousand');
  const errors = useTranslations('Thousand.errors');
  const [localMatch, setLocalMatch] = useState<ThousandMatchView | null>(null);
  const room = useRoomRoster(roomId, initialRoom);
  const synced = (room.match?.gameId === THOUSAND_GAME_ID ? room.match : initialRoom.match).state;
  const match = localMatch && localMatch.revision > synced.revision ? localMatch : synced;
  const { viewer } = room;
  const { memberId } = viewer;
  const turnState = getThousandTurnState(match, memberId);
  const { canDrawForFirstPlayer, canDraw, isPlayStep, canLayDownInitial, canExtend } = turnState;
  const { submit, isPending: isSubmitting } = useProtectedSubmission({
    title: t('actionError'),
    featureErrors: errors,
    lockSession: !viewer.isGuest,
  });
  const [lastMove, setLastMove] = useState<PendingThousandMove | null>(null);
  const pending = getThousandPendingState(isSubmitting ? lastMove : null);

  function submitMove(
    move: PendingThousandMove,
    operation: () => Promise<ActionResult<ThousandMatchView>>,
    onDone?: () => void,
  ) {
    if (isSubmitting) return;

    setLastMove(move);
    submit(operation, (next) => { setLocalMatch(next); onDone?.(); });
  }

  function drawFirstPlayerCard() {
    if (!canDrawForFirstPlayer) return;

    submitMove({ move: THOUSAND_MOVE.firstPlayerDraw },
      () => drawForFirstPlayer(roomId, initialRoom.activeMatchId, match.firstPlayerDraw.round, viewer));
  }

  function draw(source: ThousandDrawSource) {
    if (!canDraw) return;

    submitMove({ move: THOUSAND_MOVE.draw, source },
      () => drawThousandCards(roomId, initialRoom.activeMatchId, match.revision, source, viewer));
  }

  function discard(cardId: string, onDone: () => void) {
    if (!isPlayStep) return;

    submitMove({ move: THOUSAND_MOVE.discard },
      () => discardThousandCard(roomId, initialRoom.activeMatchId, match.revision, cardId, viewer), onDone);
  }

  function layDownInitial(groups: string[][], onDone: () => void) {
    if (!canLayDownInitial) return;

    submitMove({ move: THOUSAND_MOVE.layDownInitial },
      () => layDownInitialThousandMeld(roomId, initialRoom.activeMatchId, match.revision, groups, viewer), onDone);
  }

  function layDownGroup(cardIds: string[], onDone: () => void) {
    if (!canExtend) return;

    submitMove({ move: THOUSAND_MOVE.layDownGroup },
      () => layDownThousandGroup(roomId, initialRoom.activeMatchId, match.revision, cardIds, viewer), onDone);
  }

  function addToMeld(meldId: string, cardIds: string[], onDone: () => void) {
    if (!canExtend) return;

    submitMove({ move: THOUSAND_MOVE.addToMeld, meldId },
      () => addToThousandMeld(roomId, initialRoom.activeMatchId, match.revision, meldId, cardIds, viewer), onDone);
  }

  return {
    match,
    memberId,
    turnState,
    pending,
    moves: { drawFirstPlayerCard, draw, discard, layDownInitial, layDownGroup, addToMeld },
  };
}
