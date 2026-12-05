import type { ThousandMeld } from '@ludora/contracts/games/thousand';
import { useTranslations } from 'next-intl';

import type { MeldSelection } from '../hooks/use-meld-selection';
import type { MeldAddControls } from '../meld-add-controls';
import type { ThousandPendingState } from '../moves';
import { isThousandPlayingStage, THOUSAND_STAGE, type ThousandStage } from '../stage';
import type { ThousandTurnState } from '../turn-state';
import type { ThousandSeatPlayer } from '../types';
import { MeldDraft } from './meld-draft';
import { PlayerMelds } from './player-melds';

type ViewerMeldAreaProps = {
  viewer: ThousandSeatPlayer;
  melds: readonly ThousandMeld[];
  meldControls: MeldAddControls;
  stage: ThousandStage;
  turnState: ThousandTurnState;
  selection: MeldSelection;
  pending: ThousandPendingState;
  onLayDown: () => void;
};

/** Beside the piles: the trios the viewer prepares, then their groups once laid down. */
export function ViewerMeldArea({
  viewer, melds, meldControls, stage, turnState, selection, pending, onLayDown,
}: ViewerMeldAreaProps) {
  const t = useTranslations('Thousand.draft');
  const { hasLaidDown, isFirstLap, canLayDownInitial } = turnState;

  if (hasLaidDown || stage.kind === THOUSAND_STAGE.finished) {
    return <PlayerMelds memberId={viewer.memberId} name={viewer.name} melds={melds} controls={meldControls} />;
  }
  if (!isThousandPlayingStage(stage)) return null;

  function getBlockedReason() {
    if (isFirstLap) return t('firstLap');
    if (!canLayDownInitial) return t('waitForTurn');
    return null;
  }

  return (
    <MeldDraft draft={selection.draft} problems={selection.draftProblems}
      canMoveSelectionTo={selection.canMoveSelectionTo} onMoveSelectionTo={selection.moveSelectionTo}
      onReturnToHand={selection.returnToHand} blockedReason={getBlockedReason()}
      isReady={selection.isDraftReady} isSubmitting={pending.isSubmitting} isLayingDown={pending.isLayingDownInitial}
      onLayDown={onLayDown} />
  );
}
