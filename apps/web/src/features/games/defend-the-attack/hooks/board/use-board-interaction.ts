import { DEFEND_THE_ATTACK_TURN_STEP, type DefendTheAttackMatchView } from '@ludora/contracts/games/defend-the-attack';

import type { TerritoryTurn } from '../../components/board/territory-turn-actions';
import type { DefendTheAttackPendingState } from '../../moves';
import { DEFEND_THE_ATTACK_STAGE, type DefendTheAttackStage } from '../../stage';
import { useArmyMovement } from '../turn/use-army-movement';
import { useAttackFeedback } from '../turn/use-attack-feedback';
import { useMatchAttack } from '../turn/use-match-attack';
import { useReinforcementPlacement } from '../turn/use-reinforcement-placement';
import type { useDefendTheAttackMatch } from '../use-defend-the-attack-match';
import { useTerritorySelection } from './use-territory-selection';

type BoardInteractionOptions = {
  match: DefendTheAttackMatchView;
  memberId: string;
  stage: DefendTheAttackStage;
  pending: DefendTheAttackPendingState;
  moves: ReturnType<typeof useDefendTheAttackMatch>['moves'];
};

export type BoardInteraction = ReturnType<typeof useBoardInteraction>;

/**
 * What the viewer is doing on the board in the current stage: drafting reinforcements,
 * choosing an attack, or moving armies. While attack dice roll, the board shows the
 * territories as they were before the attack and accepts no input.
 */
export function useBoardInteraction({ match, memberId, stage, pending, moves }: BoardInteractionOptions) {
  const canPlace = stage.kind === DEFEND_THE_ATTACK_STAGE.viewerPlacement;
  const canAttack = stage.kind === DEFEND_THE_ATTACK_STAGE.viewerAttack;
  const canMove = stage.kind === DEFEND_THE_ATTACK_STAGE.viewerMovement;
  const selection = useTerritorySelection();
  const feedback = useAttackFeedback(match.lastAttack);
  const isDisabled = pending.isSubmitting || feedback.isRolling;
  const placement = useReinforcementPlacement(match, canPlace ? memberId : null, isDisabled, moves.placeReinforcements);
  const attack = useMatchAttack({
    match, memberId, isCombatTurn: canAttack && !feedback.isRolling, isSubmitting: isDisabled, selection, onConfirm: moves.attack,
  });
  const movement = useArmyMovement({ match, memberId, canMove, isSubmitting: isDisabled, selection });
  const boardSelection = canMove ? movement.boardSelection : attack.boardSelection;
  const draftTerritories = canMove ? movement.territories : placement.displayedTerritories;
  const territoriesBeforeAttack = feedback.isRolling ? feedback.liveAttack?.previousTerritories : undefined;
  const territories = territoriesBeforeAttack
    ? draftTerritories.map((territory) =>
      territoriesBeforeAttack.find(({ territoryId }) => territoryId === territory.territoryId) ?? territory)
    : draftTerritories;

  function getTerritoryTurn(): TerritoryTurn | null {
    if (isDisabled) return null;
    if (canPlace) {
      return { phase: DEFEND_THE_ATTACK_TURN_STEP.reinforcements, adjustArmies: placement.adjustArmies, canAdjust: placement.canAdjust };
    }
    if (!canAttack && !canMove) return null;

    const active = canMove ? movement : attack;
    return {
      phase: canMove ? DEFEND_THE_ATTACK_TURN_STEP.movement : DEFEND_THE_ATTACK_TURN_STEP.attack,
      origin: active.hasOrigin ? boardSelection.selected : null,
      targets: active.hasOrigin ? boardSelection.neighbors : new Set(),
      selectOrigin: canMove ? movement.selectOrigin : boardSelection.selectTerritory,
      selectDestination: boardSelection.selectTerritory,
    };
  }

  return {
    feedback,
    placement,
    attack,
    movement,
    isDisabled,
    territories,
    selection: boardSelection,
    movementRoute: canMove ? movement.route : undefined,
    territoryTurn: getTerritoryTurn(),
    /** Undoes the last reinforcement or army move in the current draft. */
    undo: canMove ? movement.undo : placement.undo,
  };
}
