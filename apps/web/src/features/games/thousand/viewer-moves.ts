import type { ThousandDrawSource } from '@ludora/contracts/games/thousand';

import type { MeldSelection } from './hooks/use-meld-selection';
import type { useThousandMatch } from './hooks/use-thousand-match';

type MatchMoves = ReturnType<typeof useThousandMatch>['moves'];

export type ThousandViewerMoves = ReturnType<typeof createViewerMoves>;

/**
 * The viewer's moves as the buttons describe them: each one uses the selected or
 * drafted cards and clears them once the server accepts the move.
 */
export function createViewerMoves(moves: MatchMoves, selection: MeldSelection) {
  const selectedIds = selection.selected.map(({ id }) => id);

  return {
    drawFirstPlayerCard: moves.drawFirstPlayerCard,
    draw: (source: ThousandDrawSource) => moves.draw(source),
    discardSelected() {
      const [cardId] = selectedIds;
      if (selectedIds.length !== 1) return;

      moves.discard(cardId, selection.clearSelection);
    },
    layDownSelectedGroup: () => moves.layDownGroup(selectedIds, selection.clearSelection),
    addSelectionTo: (meldId: string) => moves.addToMeld(meldId, selectedIds, selection.clearSelection),
    layDownDraft: () => moves.layDownInitial(selection.draft.map((group) => group.map(({ id }) => id)), selection.resetDraft),
  };
}
