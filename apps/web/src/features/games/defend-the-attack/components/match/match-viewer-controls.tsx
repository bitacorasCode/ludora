import type { DefendTheAttackColor } from '@ludora/contracts/games/defend-the-attack';
import { useTranslations } from 'next-intl';

import { ActionButton } from '@/components/buttons';

import type { BoardInteraction } from '../../hooks/board/use-board-interaction';
import type { DefendTheAttackPendingState } from '../../moves';
import { DEFEND_THE_ATTACK_STAGE, type DefendTheAttackStage } from '../../stage';
import type { DefendTheAttackViewerMoves } from '../../viewer-moves';
import { MatchColorPicker } from '../opening/match-color-picker';
import { MatchCombatControls } from '../turn/match-combat-controls';
import { MatchMovementControls } from '../turn/match-movement-controls';
import { ReinforcementPlacementControls } from '../turn/reinforcement-placement-controls';

type MatchViewerControlsProps = {
  stage: DefendTheAttackStage;
  pending: DefendTheAttackPendingState;
  board: BoardInteraction;
  claimedColors: ReadonlySet<DefendTheAttackColor>;
  isExpanded: boolean;
  moves: DefendTheAttackViewerMoves;
};

/** The viewer's controls for the current stage, shown above their seat. */
export function MatchViewerControls({ stage, pending, board, claimedColors, isExpanded, moves }: MatchViewerControlsProps) {
  const t = useTranslations('DefendTheAttack.opening');
  const { feedback, placement, movement, isDisabled } = board;
  const reviewLastAttack = feedback.hasResult ? feedback.review : undefined;

  switch (stage.kind) {
    case DEFEND_THE_ATTACK_STAGE.chooseColor:
      return <MatchColorPicker claimedColors={claimedColors} isSubmitting={pending.isSubmitting} onChoose={moves.chooseColor} />;
    case DEFEND_THE_ATTACK_STAGE.waitingForColors:
      return null;
    case DEFEND_THE_ATTACK_STAGE.openingRoll:
      return stage.canRoll && (
        <ActionButton size='lg' isPending={pending.isRollingOpeningDie} pendingText={t('rolling')} onClick={moves.rollOpeningDie}>
          {t('roll')}
        </ActionButton>
      );
    case DEFEND_THE_ATTACK_STAGE.viewerPlacement:
      return (
        <ReinforcementPlacementControls remaining={placement.remaining} canUndo={placement.canUndo}
          isSubmitting={isDisabled} isConfirming={pending.isPlacingReinforcements} undo={moves.undoArmyChange}
          confirm={placement.confirm} reviewLastAttack={reviewLastAttack} />
      );
    case DEFEND_THE_ATTACK_STAGE.viewerMovement:
      return <MatchMovementControls canUndo={movement.canUndo} isSubmitting={isDisabled} undo={moves.undoArmyChange}
        reviewLastAttack={reviewLastAttack} />;
    case DEFEND_THE_ATTACK_STAGE.viewerAttack:
    case DEFEND_THE_ATTACK_STAGE.otherPlacement:
    case DEFEND_THE_ATTACK_STAGE.otherTurn:
    case DEFEND_THE_ATTACK_STAGE.finished: {
      const isCombatTurn = stage.kind === DEFEND_THE_ATTACK_STAGE.viewerAttack;
      return (
        <MatchCombatControls isExpanded={isExpanded} isCombatTurn={isCombatTurn} isSubmitting={isDisabled}
          hasAttackResult={feedback.hasResult} conqueredTerritory={isCombatTurn && stage.conqueredThisTurn}
          onBeginMovement={moves.startMovement} onViewLastAttack={feedback.review} />
      );
    }
  }
}
