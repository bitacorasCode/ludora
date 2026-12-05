import { getThousandGroupProblem } from '@ludora/contracts/games/thousand';
import { useTranslations } from 'next-intl';

import { ActionButton } from '@/components/buttons';

import type { MeldSelection } from '../hooks/use-meld-selection';
import type { ThousandPendingState } from '../moves';
import { THOUSAND_STAGE, type ThousandStage } from '../stage';
import type { ThousandViewerMoves } from '../viewer-moves';
import { TurnActions } from './turn-actions';

type ViewerActionsProps = {
  stage: ThousandStage;
  selection: MeldSelection;
  pending: ThousandPendingState;
  moves: ThousandViewerMoves;
};

/** Buttons beside the viewer's name: the first-player draw, then the turn's moves. */
export function ViewerActions({ stage, selection, pending, moves }: ViewerActionsProps) {
  const t = useTranslations('Thousand.firstPlayer');

  if (stage.kind === THOUSAND_STAGE.firstPlayerDraw) {
    if (!stage.canDraw) return null;

    return (
      <ActionButton isPending={pending.isDrawingFirstPlayer} pendingText={t('drawing')} disabled={pending.isSubmitting}
        onClick={moves.drawFirstPlayerCard}>
        {t('draw')}
      </ActionButton>
    );
  }
  if (stage.kind !== THOUSAND_STAGE.viewerPlay) return null;

  return (
    <TurnActions selected={selection.selected} canLayDownGroups={stage.canExtend}
      isSelectionGroup={getThousandGroupProblem(selection.selected) === null} isSubmitting={pending.isSubmitting}
      isLayingDownGroup={pending.isLayingDownGroup} isDiscarding={pending.isDiscarding}
      onLayDownGroup={moves.layDownSelectedGroup} onDiscard={moves.discardSelected} />
  );
}
