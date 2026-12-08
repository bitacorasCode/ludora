import type { DefendTheAttackMatchView } from '@ludora/contracts/games/defend-the-attack';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import type { MatchSeatPlayer } from '../../components/match/match-seat';
import { findPlayer } from '../../components/match/match-seats';
import type { useAttackFeedback } from '../turn/use-attack-feedback';

type MatchEliminationOptions = {
  match: Pick<DefendTheAttackMatchView, 'lastAttack' | 'winner'>;
  memberId: string;
  players: readonly MatchSeatPlayer[];
  feedback: Pick<ReturnType<typeof useAttackFeedback>, 'liveAttack' | 'isRolling'>;
};

export function useMatchElimination({ match, memberId, players, feedback }: MatchEliminationOptions) {
  const t = useTranslations('DefendTheAttack.elimination');
  const [dismissed, setDismissed] = useState(false);
  const { lastAttack } = match;
  const winningAttack = lastAttack && lastAttack.revision === match.winner?.attackRevision ? lastAttack : null;
  const revealedAttack = feedback.isRolling ? null : feedback.liveAttack ?? winningAttack;
  const defeated = revealedAttack?.conquered
    ? players.find((player) => player.memberId === revealedAttack.defender.memberId && player.territoryCount === 0)
    : undefined;
  const viewer = findPlayer(players, memberId);
  const isViewerEliminated = viewer?.territoryCount === 0;

  function dismiss() {
    setDismissed(true);
  }

  return {
    announcement: defeated ? t('announcement', { name: defeated.name }) : undefined,
    isViewerEliminated,
    showDialog: !match.winner && isViewerEliminated && !dismissed,
    dismiss,
  };
}
