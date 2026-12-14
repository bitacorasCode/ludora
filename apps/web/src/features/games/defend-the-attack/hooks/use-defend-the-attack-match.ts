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

/** `fromMemberId` is null for a card drawn from the stock. */
export type ReceivedCards = { cards: TerritoryDeckCardId[]; fromMemberId: string | null };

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

/** Submits one move at a time. Moves that need cleanup take a callback that runs once the server accepts them. */
export function useDefendTheAttackMatch(roomId: string, initialRoom: DefendTheAttackRoom) {
  const t = useTranslations('DefendTheAttack');
  const errors = useTranslations('DefendTheAttack.errors');
  const [localMatch, setLocalMatch] = useState<DefendTheAttackMatchView | null>(null);
  const [receivedCards, setReceivedCards] = useState<ReceivedCards | null>(null);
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

  function placeReinforcements(placements: ReinforcementPlacement[], onDone: () => void) {
    if (stage.kind !== DEFEND_THE_ATTACK_STAGE.viewerPlacement) return;

    submitMove(DEFEND_THE_ATTACK_MOVE.placeReinforcements, () => confirmReinforcements({ ...turnRef, placements }, viewer), onDone);
  }

  function exchangeCards(cardIds: readonly TerritoryDeckCardId[], onDone: () => void) {
    if (stage.kind !== DEFEND_THE_ATTACK_STAGE.viewerPlacement || !stage.canExchangeCards || !isValidTerritoryCardSet(cardIds)) return;

    submitMove(DEFEND_THE_ATTACK_MOVE.exchangeCards, () => exchangeTerritoryCards({ ...turnRef, cardIds: [...cardIds] }, viewer), onDone);
  }

  function showReceivedCards(next: DefendTheAttackMatchView, fromMemberId: string | null) {
    const cards = next.cards.hand.filter((card) => !match.cards.hand.includes(card));
    if (cards.length) setReceivedCards({ cards, fromMemberId });
  }

  function attack(selection: AttackSelection, onDone: () => void) {
    if (stage.kind !== DEFEND_THE_ATTACK_STAGE.viewerAttack) return;

    // Eliminating a player hands over all of their cards.
    submitMove(DEFEND_THE_ATTACK_MOVE.attack, () => attackTerritory({ ...turnRef, ...selection }, viewer), (next) => {
      onDone();
      showReceivedCards(next, next.lastAttack?.defender.memberId ?? null);
    });
  }

  function startMovement(onDone: () => void) {
    if (stage.kind !== DEFEND_THE_ATTACK_STAGE.viewerAttack) return;

    submitMove(DEFEND_THE_ATTACK_MOVE.startMovement, () => startArmyMovement(turnRef, viewer), onDone);
  }

  function endTurn(moves: readonly ArmyMove[]) {
    if (stage.kind !== DEFEND_THE_ATTACK_STAGE.viewerAttack && stage.kind !== DEFEND_THE_ATTACK_STAGE.viewerMovement) return;

    submitMove(DEFEND_THE_ATTACK_MOVE.endTurn, () => finishTurn({ ...turnRef, moves: [...moves] }, viewer), (next) => {
      showReceivedCards(next, null);
    });
  }

  function dismissReceivedCards() {
    setReceivedCards(null);
  }

  return {
    match,
    memberId,
    stage,
    pending,
    receivedCards,
    dismissReceivedCards,
    moves: { chooseColor, rollOpeningDie, placeReinforcements, exchangeCards, attack, startMovement, endTurn },
  };
}
