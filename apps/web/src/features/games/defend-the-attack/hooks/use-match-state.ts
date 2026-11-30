'use client';

import { DEFEND_THE_ATTACK_GAME_ID } from '@ludora/contracts/games';
import { MATCH_TURN_PHASE, type MatchArmyMove, type MatchAttackSelection, type MatchOpening, type MatchPlayerColor, type ReinforcementPlacement } from '@ludora/contracts/games/defend-the-attack';
import { useTranslations } from 'next-intl';
import { useRef, useState, useTransition } from 'react';

import { useRoomRoster } from '@/features/rooms/hooks/use-room-roster';
import { useActionErrorToast, useProtectedRequest, useRequestScope } from '@/hooks';
import { ACTION_ERROR_CODES, type ActionResult, OPERATION_STATUS } from '@/lib/actions';

import { attackTerritory, finishCombatTurn, startArmyMovement } from '../combat-actions';
import { chooseMatchColor, confirmInitialPlacement, rollOpeningDie } from '../opening-actions';
import type { DefendTheAttackRoom } from '../types';

export function useMatchState(roomId: string, initialRoom: DefendTheAttackRoom) {
  const t = useTranslations('DefendTheAttack.opening');
  const combat = useTranslations('DefendTheAttack.combat');
  const combatErrors = useTranslations('DefendTheAttack.combat.errors');
  const roomErrors = useTranslations('Rooms.errors');
  const { execute } = useProtectedRequest();
  const { capture } = useRequestScope();
  const [localOpening, setLocalOpening] = useState<MatchOpening | null>(null);
  const [isSubmitting, startTransition] = useTransition();
  const inFlight = useRef(false);
  const room = useRoomRoster(roomId, initialRoom);
  const { state: synced, viewerMission } = room.match?.gameId === DEFEND_THE_ATTACK_GAME_ID ? room.match : initialRoom.match;
  const opening = localOpening && localOpening.revision > synced.revision ? localOpening : synced;
  const { viewer: { memberId } } = room;
  const canChooseColor = opening.players.some((player) => player.memberId === memberId && player.color === null);
  const canRoll = viewerMission !== null && opening.eligibleMemberIds.includes(memberId)
    && !opening.rolls.some((roll) => roll.memberId === memberId && roll.round === opening.round);
  const canPlace = opening.initialPlacementMemberId === memberId;
  const isCombatTurn = opening.combat?.turnMemberId === memberId;
  const isMovementPhase = opening.combat?.phase === MATCH_TURN_PHASE.movement;
  const canMove = isCombatTurn && isMovementPhase;
  const canAttack = isCombatTurn && !isMovementPhase;
  const { showError, dismissError } = useActionErrorToast({
    title: opening.combat ? combat('actionError') : t(canChooseColor ? 'colorError' : canPlace ? 'placementError' : 'rollError'),
    featureErrors: opening.combat ? combatErrors : roomErrors,
  });

  function chooseColor(color: MatchPlayerColor) {
    if (!canChooseColor || opening.players.some((player) => player.color === color)) return;

    submit(() => chooseMatchColor(roomId, initialRoom.activeMatchId, color, room.viewer));
  }

  function roll() {
    if (!canRoll) return;

    submit(() => rollOpeningDie(roomId, initialRoom.activeMatchId, opening.round, room.viewer));
  }

  function confirmPlacement(placements: ReinforcementPlacement[]) {
    if (!canPlace) return;

    submit(() => confirmInitialPlacement(roomId, initialRoom.activeMatchId, placements, room.viewer));
  }

  function confirmAttack(selection: MatchAttackSelection, onResolved: () => void) {
    if (!canAttack) return;

    submit(() => attackTerritory(roomId, initialRoom.activeMatchId, opening.revision, selection, room.viewer), onResolved);
  }

  function beginMovement(onResolved: () => void) {
    if (!canAttack) return;

    submit(() => startArmyMovement(roomId, initialRoom.activeMatchId, opening.revision, room.viewer), onResolved);
  }

  function endTurn(moves: readonly MatchArmyMove[] = []) {
    if (!isCombatTurn) return;

    submit(() => finishCombatTurn(roomId, initialRoom.activeMatchId, opening.revision, moves, room.viewer));
  }

  function submit(operation: () => Promise<ActionResult<MatchOpening>>, onSuccess?: () => void) {
    if (inFlight.current) return;

    inFlight.current = true;
    dismissError();
    const isCurrent = capture();

    startTransition(async () => {
      try {
        const result = await execute(operation, { lockSession: !room.viewer.isGuest });

        if (!result || !isCurrent()) return;
        if (result.status === OPERATION_STATUS.error) {
          showError(result.error);
          return;
        }

        setLocalOpening(result.data);
        onSuccess?.();
      } catch {
        if (isCurrent()) showError({ errorCode: ACTION_ERROR_CODES.unexpected });
      } finally {
        inFlight.current = false;
      }
    });
  }

  return {
    opening, memberId, viewerMission, canChooseColor, canPlace, canRoll, isSubmitting,
    canAttack, canMove, isMovementPhase, chooseColor, confirmPlacement, roll, confirmAttack, beginMovement, endTurn,
  };
}
