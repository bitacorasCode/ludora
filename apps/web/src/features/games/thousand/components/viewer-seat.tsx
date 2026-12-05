import type { MeldSelection } from '../hooks/use-meld-selection';
import type { ThousandPendingState } from '../moves';
import { isThousandPlayingStage, THOUSAND_STAGE, type ThousandStage } from '../stage';
import type { ThousandSeatPlayer } from '../types';
import type { ThousandViewerMoves } from '../viewer-moves';
import { ThousandHand } from './thousand-hand';
import { ThousandSeat } from './thousand-seat';
import { ViewerActions } from './viewer-actions';

type ViewerSeatProps = {
  viewer: ThousandSeatPlayer;
  stage: ThousandStage;
  selection: MeldSelection;
  pending: ThousandPendingState;
  moves: ThousandViewerMoves;
  /** Cards from the viewer's latest draw. */
  drawnCardIds: readonly string[];
};

/** The viewer's seat: their name and buttons, then their hand once it is dealt. */
export function ViewerSeat({ viewer, stage, selection, pending, moves, drawnCardIds }: ViewerSeatProps) {
  const isPlaying = stage.kind === THOUSAND_STAGE.viewerPlay;

  return (
    <ThousandSeat player={viewer} showHandBacks={false}
      actions={<ViewerActions stage={stage} selection={selection} pending={pending} moves={moves} />}>
      {stage.kind !== THOUSAND_STAGE.firstPlayerDraw && (
        <ThousandHand cards={selection.looseCards} selectedIds={selection.selectedSet}
          newCardIds={new Set(isPlaying ? drawnCardIds : [])} isSelectable={isThousandPlayingStage(stage)}
          onToggle={selection.toggle} />
      )}
    </ThousandSeat>
  );
}
