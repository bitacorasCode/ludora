'use client';

import { DEFEND_THE_ATTACK_GAME_ID } from '@ludora/contracts/games';
import {
  type ArmyMove,
  type AttackSelection,
  type DefendTheAttackColor,
  type DefendTheAttackMatchView,
  isValidTerritoryCardSet,
  type ReinforcementPlacement,
  type TerritoryDeckCardId,
} from '@ludora/contracts/games/defend-the-attack';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { useRoomRoster } from '@/features/rooms/hooks/use-room-roster';
import { useProtectedSubmission } from '@/hooks';
import type { ActionResult } from '@/lib/actions';

import {
  attackTerritory,
  chooseMatchColor,
  confirmReinforcements,
  exchangeTerritoryCards,
  finishTurn,
  rollForFirstPlayer,
  startArmyMovement,
} from '../actions';
import { DEFEND_THE_ATTACK_MOVE, type DefendTheAttackMove, getDefendTheAttackPendingState } from '../moves';
import { DEFEND_THE_ATTACK_STAGE, type DefendTheAttackStage, getDefendTheAttackStage } from '../stage';
import type { DefendTheAttackRoom } from '../types';

/** The error toast's title for a move made in `stage`. */
function getErrorTitleKey(stage: DefendTheAttackStage) {
  switch (stage.kind) {
    case DEFEND_THE_ATTACK_STAGE.chooseColor:
      return 'opening.colorError';
    case DEFEND_THE_ATTACK_STAGE.openingRoll:
      return 'opening.rollError';
    case DEFEND_THE_ATTACK_STAGE.viewerPlacement:
      return 'reinforcements.error';
    default:
      return 'combat.actionError';
  }
}

/**
 * Keeps the polled match in sync with the viewer's own moves and submits one move at a
 * time. Moves that need cleanup take the callback to run once the server accepts them.
 */
export function useDefendTheAttackMatch(roomId: string, initialRoom: DefendTheAttackRoom) {
  const t = useTranslations('DefendTheAttack');
  const errors = useTranslations('DefendTheAttack.errors');
  const [localMatch, setLocalMatch] = useState<DefendTheAttackMatchView | null>(null);
  const [drawnCard, setDrawnCard] = useState<TerritoryDeckCardId | null>(null);
  const [lastMove, setLastMove] = useState<DefendTheAttackMove | null>(null);
  const room = useRoomRoster(roomId, initialRoom);
  const synced = room.match?.gameId === DEFEND_THE_ATTACK_GAME_ID ? room.match.state : initialRoom.match.state;
  const match = localMatch && localMatch.revision > synced.revision ? localMatch : synced;
  const { viewer } = room;
  const { memberId } = viewer;
  const stage = getDefendTheAttackStage(match, memberId);
  const { submit, isPending: isSubmitting } = useProtectedSubmission({
    title: t(getErrorTitleKey(stage)),
    featureErrors: errors,
    lockSession: !viewer.isGuest,
  });
  const pending = getDefendTheAttackPendingState(isSubmitting ? lastMove : null);
  const matchRef = { roomId, matchId: initialRoom.activeMatchId };
  const turnRef = { ...matchRef, expectedRevision: match.revision };

  function submitMove(
    move: DefendTheAttackMove,
    operation: () => Promise<ActionResult<DefendTheAttackMatchView>>,
    onDone?: (next: DefendTheAttackMatchView) => void,
  ) {
    if (isSubmitting) return;

    setLastMove(move);
    submit(operation, (next) => {
      setLocalMatch(next);
      onDone?.(next);
    });
  }

  function chooseColor(color: DefendTheAttackColor) {
    if (stage.kind !== DEFEND_THE_ATTACK_STAGE.chooseColor || match.players.some((player) => player.color === color)) return;

    submitMove(DEFEND_THE_ATTACK_MOVE.chooseColor, () => chooseMatchColor({ ...matchRef, color }, viewer));
  }

  function rollOpeningDie() {
    if (stage.kind !== DEFEND_THE_ATTACK_STAGE.openingRoll || !stage.canRoll) return;

    submitMove(DEFEND_THE_ATTACK_MOVE.rollOpeningDie,
      () => rollForFirstPlayer({ ...matchRef, round: match.openingRoll.round }, viewer));
  }

  function placeReinforcements(placements: ReinforcementPlacement[]) {
    if (stage.kind !== DEFEND_THE_ATTACK_STAGE.viewerPlacement) return;

    submitMove(DEFEND_THE_ATTACK_MOVE.placeReinforcements, () => confirmReinforcements({ ...turnRef, placements }, viewer));
  }

  function exchangeCards(cardIds: readonly TerritoryDeckCardId[], onDone: () => void) {
    if (stage.kind !== DEFEND_THE_ATTACK_STAGE.viewerPlacement || !stage.canExchangeCards || !isValidTerritoryCardSet(cardIds)) return;

    submitMove(DEFEND_THE_ATTACK_MOVE.exchangeCards, () => exchangeTerritoryCards({ ...turnRef, cardIds: [...cardIds] }, viewer), onDone);
  }

  function attack(selection: AttackSelection, onDone: () => void) {
    if (stage.kind !== DEFEND_THE_ATTACK_STAGE.viewerAttack) return;

    submitMove(DEFEND_THE_ATTACK_MOVE.attack, () => attackTerritory({ ...turnRef, ...selection }, viewer), onDone);
  }

  function startMovement(onDone: () => void) {
    if (stage.kind !== DEFEND_THE_ATTACK_STAGE.viewerAttack) return;

    submitMove(DEFEND_THE_ATTACK_MOVE.startMovement, () => startArmyMovement(turnRef, viewer), onDone);
  }

  function endTurn(moves: readonly ArmyMove[]) {
    if (stage.kind !== DEFEND_THE_ATTACK_STAGE.viewerAttack && stage.kind !== DEFEND_THE_ATTACK_STAGE.viewerMovement) return;

    submitMove(DEFEND_THE_ATTACK_MOVE.endTurn, () => finishTurn({ ...turnRef, moves: [...moves] }, viewer), (next) => {
      if (next.cards.hand.length > match.cards.hand.length) setDrawnCard(next.cards.hand.at(-1) ?? null);
    });
  }

  function dismissDrawnCard() {
    setDrawnCard(null);
  }

  return {
    match,
    memberId,
    stage,
    pending,
    drawnCard,
    dismissDrawnCard,
    moves: { chooseColor, rollOpeningDie, placeReinforcements, exchangeCards, attack, startMovement, endTurn },
  };
}
