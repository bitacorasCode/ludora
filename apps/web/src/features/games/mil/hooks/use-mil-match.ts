'use client';

import { MIL_GAME_ID } from '@ludora/contracts/games';
import { MIL_MATCH_PHASE, MIL_TURN_STEP, type MilDrawSource, type MilMatchView } from '@ludora/contracts/games/mil';
import { useTranslations } from 'next-intl';
import { useRef, useState, useTransition } from 'react';

import { useRoomRoster } from '@/features/rooms/hooks/use-room-roster';
import { useActionErrorToast, useProtectedRequest, useRequestScope } from '@/hooks';
import { ACTION_ERROR_CODES, type ActionResult, OPERATION_STATUS } from '@/lib/actions';

import { discardMilCard, drawForFirstPlayer, drawMilCards } from '../actions';
import type { MilRoom } from '../types';

/** Keeps the polled match in sync with the viewer's own moves and submits one move at a time. */
export function useMilMatch(roomId: string, initialRoom: MilRoom) {
  const t = useTranslations('Mil');
  const errors = useTranslations('Mil.errors');
  const { execute } = useProtectedRequest();
  const { capture } = useRequestScope();
  const [localMatch, setLocalMatch] = useState<MilMatchView | null>(null);
  const [isSubmitting, startTransition] = useTransition();
  const inFlight = useRef(false);
  const room = useRoomRoster(roomId, initialRoom);
  const synced = (room.match?.gameId === MIL_GAME_ID ? room.match : initialRoom.match).state;
  const match = localMatch && localMatch.revision > synced.revision ? localMatch : synced;
  const { viewer } = room;
  const { memberId } = viewer;
  const { firstPlayerDraw, turn } = match;
  const isFirstPlayerDraw = match.phase === MIL_MATCH_PHASE.firstPlayerDraw;
  const canDrawForFirstPlayer = isFirstPlayerDraw && firstPlayerDraw.eligibleMemberIds.includes(memberId)
    && !firstPlayerDraw.draws.some((draw) => draw.memberId === memberId && draw.round === firstPlayerDraw.round);
  const isViewerTurn = turn?.memberId === memberId;
  const canDraw = isViewerTurn && turn.step === MIL_TURN_STEP.draw;
  const canDiscard = isViewerTurn && turn.step === MIL_TURN_STEP.discard;
  const { showError, dismissError } = useActionErrorToast({ title: t('actionError'), featureErrors: errors });

  function drawFirstPlayerCard() {
    if (!canDrawForFirstPlayer) return;

    submit(() => drawForFirstPlayer(roomId, initialRoom.activeMatchId, firstPlayerDraw.round, viewer));
  }

  function draw(source: MilDrawSource) {
    if (!canDraw) return;

    submit(() => drawMilCards(roomId, initialRoom.activeMatchId, match.revision, source, viewer));
  }

  function discard(cardId: string) {
    if (!canDiscard) return;

    submit(() => discardMilCard(roomId, initialRoom.activeMatchId, match.revision, cardId, viewer));
  }

  function submit(operation: () => Promise<ActionResult<MilMatchView>>) {
    if (inFlight.current) return;

    inFlight.current = true;
    dismissError();
    const isCurrent = capture();

    startTransition(async () => {
      try {
        const result = await execute(operation, { lockSession: !viewer.isGuest });

        if (!result || !isCurrent()) return;
        if (result.status === OPERATION_STATUS.error) {
          showError(result.error);
          return;
        }

        setLocalMatch(result.data);
      } catch {
        if (isCurrent()) showError({ errorCode: ACTION_ERROR_CODES.unexpected });
      } finally {
        inFlight.current = false;
      }
    });
  }

  return {
    match, memberId, isSubmitting, isFirstPlayerDraw, canDrawForFirstPlayer, canDraw, canDiscard,
    drawFirstPlayerCard, draw, discard,
  };
}
