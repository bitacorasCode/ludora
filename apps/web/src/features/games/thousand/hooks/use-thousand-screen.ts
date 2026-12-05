'use client';

import { createMeldAddControls } from '../meld-add-controls';
import { getThousandStage } from '../stage';
import type { ThousandRoom } from '../types';
import { createViewerMoves } from '../viewer-moves';
import { useMeldSelection } from './use-meld-selection';
import { useThousandMatch } from './use-thousand-match';
import { useThousandTable } from './use-thousand-table';

/**
 * Everything the match screen needs: the synced match, what the table shows, the
 * viewer's selection, the current stage, and the moves the buttons trigger.
 */
export function useThousandScreen(roomId: string, room: ThousandRoom) {
  const { match, memberId, turnState, pending, moves } = useThousandMatch(roomId, room);
  const table = useThousandTable(match, memberId);
  const selection = useMeldSelection(table.hand);
  const viewerMoves = createViewerMoves(moves, selection);
  const stage = getThousandStage({
    match,
    turnState,
    isRevealingFirstPlayer: table.deal.isWaitingToStart,
    isDealing: table.deal.isDealing,
  });

  return {
    match,
    memberId,
    turnState,
    stage,
    table,
    selection,
    pending,
    moves: viewerMoves,
    meldControls: createMeldAddControls({
      selected: selection.selected,
      canExtend: turnState.canExtend,
      pending,
      onAdd: viewerMoves.addSelectionTo,
    }),
  };
}
