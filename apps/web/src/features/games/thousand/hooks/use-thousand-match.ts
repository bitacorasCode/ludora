'use client';

import { THOUSAND_GAME_ID } from '@ludora/contracts/games';
import {
  isThousandFirstLap,
  THOUSAND_MATCH_PHASE,
  THOUSAND_TURN_STEP,
  type ThousandDrawSource,
  type ThousandMatchView,
} from '@ludora/contracts/games/thousand';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { useRoomRoster } from '@/features/rooms/hooks/use-room-roster';
import { useProtectedSubmission } from '@/hooks';

import {
  addToThousandMeld,
  discardThousandCard,
  drawForFirstPlayer,
  drawThousandCards,
  layDownInitialThousandMeld,
  layDownThousandGroup,
} from '../actions';
import type { ThousandRoom } from '../types';

/** Keeps the polled match in sync with the viewer's own moves and submits one move at a time. */
export function useThousandMatch(roomId: string, initialRoom: ThousandRoom) {
  const t = useTranslations('Thousand');
  const errors = useTranslations('Thousand.errors');
  const [localMatch, setLocalMatch] = useState<ThousandMatchView | null>(null);
  const room = useRoomRoster(roomId, initialRoom);
  const synced = (room.match?.gameId === THOUSAND_GAME_ID ? room.match : initialRoom.match).state;
  const match = localMatch && localMatch.revision > synced.revision ? localMatch : synced;
  const { viewer } = room;
  const { memberId } = viewer;
  const { firstPlayerDraw, turn } = match;
  const isFirstPlayerDraw = match.phase === THOUSAND_MATCH_PHASE.firstPlayerDraw;
  const canDrawForFirstPlayer = isFirstPlayerDraw && firstPlayerDraw.eligibleMemberIds.includes(memberId)
    && !firstPlayerDraw.draws.some((draw) => draw.memberId === memberId && draw.round === firstPlayerDraw.round);
  const isViewerTurn = turn?.memberId === memberId;
  const canDraw = isViewerTurn && turn.step === THOUSAND_TURN_STEP.draw;
  const isPlayStep = isViewerTurn && turn.step === THOUSAND_TURN_STEP.play;
  const laidDownTurn = match.players.find((player) => player.memberId === memberId)?.laidDownTurn ?? null;
  const isFirstLap = isThousandFirstLap(match.turnNumber, match.players.length);
  const hasLaidDown = laidDownTurn !== null;
  const laidDownThisTurn = laidDownTurn === match.turnNumber;
  // The first lay-down waits for the second lap; new groups and additions wait for the next turn.
  const canLayDownInitial = isPlayStep && !hasLaidDown && !isFirstLap;
  const canExtend = isPlayStep && hasLaidDown && !laidDownThisTurn;
  const { submit, isPending: isSubmitting } = useProtectedSubmission({
    title: t('actionError'),
    featureErrors: errors,
    lockSession: !viewer.isGuest,
  });

  function drawFirstPlayerCard() {
    if (!canDrawForFirstPlayer) return;

    submit(() => drawForFirstPlayer(roomId, initialRoom.activeMatchId, firstPlayerDraw.round, viewer), setLocalMatch);
  }

  function draw(source: ThousandDrawSource) {
    if (!canDraw) return;

    submit(() => drawThousandCards(roomId, initialRoom.activeMatchId, match.revision, source, viewer), setLocalMatch);
  }

  function discard(cardId: string, onDone: () => void) {
    if (!isPlayStep) return;

    submit(() => discardThousandCard(roomId, initialRoom.activeMatchId, match.revision, cardId, viewer),
      (next) => { setLocalMatch(next); onDone(); });
  }

  function layDownInitial(groups: string[][], onDone: () => void) {
    if (!canLayDownInitial) return;

    submit(() => layDownInitialThousandMeld(roomId, initialRoom.activeMatchId, match.revision, groups, viewer),
      (next) => { setLocalMatch(next); onDone(); });
  }

  function layDownGroup(cardIds: string[], onDone: () => void) {
    if (!canExtend) return;

    submit(() => layDownThousandGroup(roomId, initialRoom.activeMatchId, match.revision, cardIds, viewer),
      (next) => { setLocalMatch(next); onDone(); });
  }

  function addToMeld(meldId: string, cardIds: string[], onDone: () => void) {
    if (!canExtend) return;

    submit(() => addToThousandMeld(roomId, initialRoom.activeMatchId, match.revision, meldId, cardIds, viewer),
      (next) => { setLocalMatch(next); onDone(); });
  }

  return {
    match, memberId, isSubmitting, isFirstPlayerDraw, canDrawForFirstPlayer, canDraw,
    isPlayStep, isFirstLap, hasLaidDown, laidDownThisTurn, canLayDownInitial, canExtend,
    drawFirstPlayerCard, draw, discard, layDownInitial, layDownGroup, addToMeld,
  };
}
