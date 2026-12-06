'use client';

import { DEFEND_THE_ATTACK_GAME_ID } from '@ludora/contracts/games';
import {
  type ArmyMove,
  type AttackSelection,
  DEFEND_THE_ATTACK_MATCH_PHASE,
  DEFEND_THE_ATTACK_TURN_STEP,
  type DefendTheAttackColor,
  type DefendTheAttackMatchView,
  isValidTerritoryCardSet,
  REINFORCEMENT_SOURCE,
  type ReinforcementPlacement,
  TERRITORY_CARD_SET_SIZE,
  type TerritoryDeckCardId,
} from '@ludora/contracts/games/defend-the-attack';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { useRoomRoster } from '@/features/rooms/hooks/use-room-roster';
import { useProtectedSubmission } from '@/hooks';
import type { ActionResult } from '@/lib/actions';

import { attackTerritory, finishCombatTurn, startArmyMovement } from '../combat-actions';
import { chooseMatchColor, rollOpeningDie } from '../opening-actions';
import { confirmReinforcements, exchangeTerritoryCards } from '../reinforcement-actions';
import type { DefendTheAttackRoom } from '../types';

export function useMatchState(roomId: string, initialRoom: DefendTheAttackRoom) {
  const t = useTranslations('DefendTheAttack.opening');
  const combat = useTranslations('DefendTheAttack.combat');
  const errors = useTranslations('DefendTheAttack.errors');
  const reinforcement = useTranslations('DefendTheAttack.reinforcements');
  const [localMatch, setLocalMatch] = useState<DefendTheAttackMatchView | null>(null);
  const [drawnCard, setDrawnCard] = useState<TerritoryDeckCardId | null>(null);
  const room = useRoomRoster(roomId, initialRoom);
  const synced = room.match?.gameId === DEFEND_THE_ATTACK_GAME_ID ? room.match.state : initialRoom.match.state;
  const match = localMatch && localMatch.revision > synced.revision ? localMatch : synced;
  const { viewer: { memberId } } = room;
  const { phase, turn, openingRoll } = match;
  const isViewerTurn = turn?.memberId === memberId;
  const canChooseColor = phase === DEFEND_THE_ATTACK_MATCH_PHASE.colors
    && match.players.some((player) => player.memberId === memberId && player.color === null);
  const canRoll = phase === DEFEND_THE_ATTACK_MATCH_PHASE.openingRoll && openingRoll.eligibleMemberIds.includes(memberId)
    && !openingRoll.rolls.some((roll) => roll.memberId === memberId && roll.round === openingRoll.round);
  const canPlace = isViewerTurn && turn.step === DEFEND_THE_ATTACK_TURN_STEP.reinforcements;
  const canAttack = isViewerTurn && turn.step === DEFEND_THE_ATTACK_TURN_STEP.attack;
  const canMove = isViewerTurn && turn.step === DEFEND_THE_ATTACK_TURN_STEP.movement;
  const alreadyExchanged = match.reinforcements?.sources.some(({ kind }) => kind === REINFORCEMENT_SOURCE.cardExchange);
  const canExchangeCards = canPlace && phase === DEFEND_THE_ATTACK_MATCH_PHASE.turns && !alreadyExchanged
    && match.cards.hand.length >= TERRITORY_CARD_SET_SIZE;
  const { submit, isPending: isSubmitting } = useProtectedSubmission({
    title: canPlace ? reinforcement('error') : turn ? combat('actionError') : t(canChooseColor ? 'colorError' : 'rollError'),
    featureErrors: errors,
    lockSession: !room.viewer.isGuest,
  });

  function submitMove(
    operation: () => Promise<ActionResult<DefendTheAttackMatchView>>,
    onResolved?: (nextMatch: DefendTheAttackMatchView) => void,
  ) {
    submit(operation, (nextMatch) => {
      setLocalMatch(nextMatch);
      onResolved?.(nextMatch);
    });
  }

  function chooseColor(color: DefendTheAttackColor) {
    if (!canChooseColor || match.players.some((player) => player.color === color)) return;

    submitMove(() => chooseMatchColor(roomId, initialRoom.activeMatchId, color, room.viewer));
  }

  function roll() {
    if (!canRoll) return;

    submitMove(() => rollOpeningDie(roomId, initialRoom.activeMatchId, openingRoll.round, room.viewer));
  }

  function confirmPlacement(placements: ReinforcementPlacement[]) {
    if (!canPlace) return;

    submitMove(() => confirmReinforcements(roomId, initialRoom.activeMatchId, match.revision, placements, room.viewer));
  }

  function exchangeCards(cardIds: readonly TerritoryDeckCardId[], onResolved: () => void) {
    if (!canExchangeCards || !isValidTerritoryCardSet(cardIds)) return;

    submitMove(() => exchangeTerritoryCards(roomId, initialRoom.activeMatchId, match.revision, cardIds, room.viewer), onResolved);
  }

  function confirmAttack(selection: AttackSelection, onResolved: () => void) {
    if (!canAttack) return;

    submitMove(() => attackTerritory(roomId, initialRoom.activeMatchId, match.revision, selection, room.viewer), onResolved);
  }

  function beginMovement(onResolved: () => void) {
    if (!canAttack) return;

    submitMove(() => startArmyMovement(roomId, initialRoom.activeMatchId, match.revision, room.viewer), onResolved);
  }

  function endTurn(moves: readonly ArmyMove[] = []) {
    if (!canAttack && !canMove) return;

    submitMove(() => finishCombatTurn(roomId, initialRoom.activeMatchId, match.revision, moves, room.viewer), (nextMatch) => {
      if (nextMatch.cards.hand.length > match.cards.hand.length) setDrawnCard(nextMatch.cards.hand.at(-1) ?? null);
    });
  }

  function dismissDraw() {
    setDrawnCard(null);
  }

  return {
    match, memberId, drawnCard, dismissDraw, canChooseColor, canPlace, canRoll, isSubmitting,
    canAttack, canMove, chooseColor, confirmPlacement, roll, confirmAttack, beginMovement, endTurn,
    canExchangeCards, exchangeCards,
  };
}
