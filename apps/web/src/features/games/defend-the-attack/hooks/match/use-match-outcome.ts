import type { DefendTheAttackMatchView } from '@ludora/contracts/games/defend-the-attack';
import { useState } from 'react';

import type { MatchSeatPlayer } from '../../components/match/match-seat';
import type { useAttackFeedback } from '../turn/use-attack-feedback';
import { useMatchElimination } from './use-match-elimination';
import type { useMatchStatusText } from './use-match-status-text';

export const MATCH_OUTCOME = { victory: 'victory', elimination: 'elimination' } as const;

export type MatchOutcomeDialog =
  | { kind: typeof MATCH_OUTCOME.victory; open: boolean; title: string; description: string; dismiss: () => void }
  | { kind: typeof MATCH_OUTCOME.elimination; open: boolean; dismiss: () => void };

type MatchOutcomeOptions = {
  match: Pick<DefendTheAttackMatchView, 'lastAttack' | 'winner'>;
  memberId: string;
  players: readonly MatchSeatPlayer[];
  feedback: ReturnType<typeof useAttackFeedback>;
  status: ReturnType<typeof useMatchStatusText>;
};

/**
 * The board's status line and the dialog that announces a victory or the viewer's
 * elimination. Each dialog waits for the deciding dice to settle and stays closed
 * once dismissed.
 */
export function useMatchOutcome({ match, memberId, players, feedback, status }: MatchOutcomeOptions) {
  const elimination = useMatchElimination({ match, memberId, players, feedback });
  const [victoryDismissed, setVictoryDismissed] = useState(false);
  const winningDiceAreVisible = feedback.liveAttack !== null && feedback.liveAttack.revision === match.winner?.attackRevision;
  const { announcement } = elimination;

  function getDialog(): MatchOutcomeDialog | null {
    if (status.isVictory) {
      return {
        kind: MATCH_OUTCOME.victory,
        open: !winningDiceAreVisible && !victoryDismissed,
        title: status.status,
        description: status.statusDetail,
        dismiss: () => setVictoryDismissed(true),
      };
    }
    if (match.winner || !elimination.isViewerEliminated) return null;

    return { kind: MATCH_OUTCOME.elimination, open: elimination.showDialog, dismiss: elimination.dismiss };
  }

  const dialog = getDialog();

  return {
    status: !status.isVictory && announcement ? announcement : status.status,
    statusDetail: status.isVictory && announcement ? [status.statusDetail, announcement].join(' · ') : status.statusDetail,
    dialog,
    isDialogOpen: dialog?.open === true,
  };
}
