'use client';

import { isValidTerritoryCardSet, TERRITORY_CARD_SET_SIZE, type TerritoryDeckCardId } from '@ludora/contracts/cards/territory';
import { DEFEND_THE_ATTACK_GAME_ID } from '@ludora/contracts/games';
import { type DefendTheAttackMatchView, MATCH_TURN_PHASE, type MatchArmyMove, type MatchAttackSelection, type MatchPlayerColor, REINFORCEMENT_SOURCE, type ReinforcementPlacement } from '@ludora/contracts/games/defend-the-attack';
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
  const combatErrors = useTranslations('DefendTheAttack.combat.errors');
  const reinforcement = useTranslations('DefendTheAttack.reinforcements');
  const roomErrors = useTranslations('Rooms.errors');
  const [localOpening, setLocalOpening] = useState<DefendTheAttackMatchView | null>(null);
  const [drawnCard, setDrawnCard] = useState<TerritoryDeckCardId | null>(null);
  const room = useRoomRoster(roomId, initialRoom);
  const { state: synced, viewerMission } = room.match?.gameId === DEFEND_THE_ATTACK_GAME_ID ? room.match : initialRoom.match;
  const opening = localOpening && localOpening.revision > synced.revision ? localOpening : synced;
  const { viewer: { memberId } } = room;
  const canChooseColor = opening.players.some((player) => player.memberId === memberId && player.color === null);
  const canRoll = viewerMission !== null && opening.eligibleMemberIds.includes(memberId)
    && !opening.rolls.some((roll) => roll.memberId === memberId && roll.round === opening.round);
  const isCombatTurn = opening.combat?.turnMemberId === memberId;
  const isReinforcementPhase = opening.combat?.phase === MATCH_TURN_PHASE.reinforcements;
  const isMovementPhase = opening.combat?.phase === MATCH_TURN_PHASE.movement;
  const canPlace = opening.initialPlacementMemberId === memberId || (isCombatTurn && isReinforcementPhase);
  const canMove = isCombatTurn && isMovementPhase;
  const canAttack = isCombatTurn && opening.combat?.phase === MATCH_TURN_PHASE.attack;
  const alreadyExchanged = opening.reinforcements?.sources.some(({ kind }) => kind === REINFORCEMENT_SOURCE.cardExchange);
  const canExchangeCards = isCombatTurn && isReinforcementPhase && !alreadyExchanged && opening.cards.hand.length >= TERRITORY_CARD_SET_SIZE;
  const { submit, isPending: isSubmitting } = useProtectedSubmission({
    title: canPlace ? reinforcement('error') : opening.combat ? combat('actionError') : t(canChooseColor ? 'colorError' : 'rollError'),
    featureErrors: opening.combat || canPlace ? combatErrors : roomErrors,
    lockSession: !room.viewer.isGuest,
  });

  function submitMove(
    operation: () => Promise<ActionResult<DefendTheAttackMatchView>>,
    onResolved?: (nextOpening: DefendTheAttackMatchView) => void,
  ) {
    submit(operation, (nextOpening) => {
      setLocalOpening(nextOpening);
      onResolved?.(nextOpening);
    });
  }

  function chooseColor(color: MatchPlayerColor) {
    if (!canChooseColor || opening.players.some((player) => player.color === color)) return;

    submitMove(() => chooseMatchColor(roomId, initialRoom.activeMatchId, color, room.viewer));
  }

  function roll() {
    if (!canRoll) return;

    submitMove(() => rollOpeningDie(roomId, initialRoom.activeMatchId, opening.round, room.viewer));
  }

  function confirmPlacement(placements: ReinforcementPlacement[]) {
    if (!canPlace) return;

    submitMove(() => confirmReinforcements(roomId, initialRoom.activeMatchId, opening.revision, placements, room.viewer));
  }

  function exchangeCards(cardIds: readonly TerritoryDeckCardId[], onResolved: () => void) {
    if (!canExchangeCards || !isValidTerritoryCardSet(cardIds)) return;

    submitMove(() => exchangeTerritoryCards(roomId, initialRoom.activeMatchId, opening.revision, cardIds, room.viewer), onResolved);
  }

  function confirmAttack(selection: MatchAttackSelection, onResolved: () => void) {
    if (!canAttack) return;

    submitMove(() => attackTerritory(roomId, initialRoom.activeMatchId, opening.revision, selection, room.viewer), onResolved);
  }

  function beginMovement(onResolved: () => void) {
    if (!canAttack) return;

    submitMove(() => startArmyMovement(roomId, initialRoom.activeMatchId, opening.revision, room.viewer), onResolved);
  }

  function endTurn(moves: readonly MatchArmyMove[] = []) {
    if (!canAttack && !canMove) return;

    submitMove(() => finishCombatTurn(roomId, initialRoom.activeMatchId, opening.revision, moves, room.viewer), (nextOpening) => {
      if (nextOpening.cards.hand.length > opening.cards.hand.length) setDrawnCard(nextOpening.cards.hand.at(-1) ?? null);
    });
  }

  function dismissDraw() {
    setDrawnCard(null);
  }

  return {
    opening, memberId, viewerMission, drawnCard, dismissDraw, canChooseColor, canPlace, canRoll, isSubmitting,
    canAttack, canMove, isReinforcementPhase, isMovementPhase, chooseColor, confirmPlacement, roll, confirmAttack, beginMovement, endTurn,
    canExchangeCards, exchangeCards,
  };
}
