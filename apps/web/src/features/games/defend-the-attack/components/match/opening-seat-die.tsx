import type { MatchOpeningRoll } from '@ludora/contracts/games/defend-the-attack';
import { useEffect, useState } from 'react';

import { getDiceRollDurationMs } from '../../dice-motion';
import { AnimatedMatchDie } from './animated-match-die';

const ELIMINATED_DIE_REVEAL_MS = 450;

type OpeningSeatDieProps = {
  roll?: MatchOpeningRoll;
  eliminatedFromRoll: boolean;
};

export function OpeningSeatDie({ roll, eliminatedFromRoll }: OpeningSeatDieProps) {
  const round = roll?.round;
  const [initialRound] = useState(round);
  const [settledRound, setSettledRound] = useState(round);
  const [revealedRound, setRevealedRound] = useState(round);

  useEffect(() => {
    if (round === undefined || round === initialRound) return;

    const duration = getDiceRollDurationMs();
    const settle = window.setTimeout(() => setSettledRound(round), duration);
    const finish = window.setTimeout(() => setRevealedRound(round), duration + ELIMINATED_DIE_REVEAL_MS);
    return () => {
      window.clearTimeout(settle);
      window.clearTimeout(finish);
    };
  }, [initialRound, round]);

  if (!roll || (eliminatedFromRoll && round === revealedRound)) return null;

  return <AnimatedMatchDie key={roll.round} value={roll.value} isRolling={round !== settledRound} />;
}
