import type { OpeningDieRoll } from '@ludora/contracts/games/defend-the-attack';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

import { getDiceRollDurationMs } from '../../dice-motion';
import { AnimatedMatchDie } from '../dice/animated-match-die';

const ELIMINATED_DIE_REVEAL_MS = 450;

type OpeningSeatDieProps = {
  roll?: OpeningDieRoll;
  playerName: string;
  eliminatedFromRoll: boolean;
};

export function OpeningSeatDie({ roll, playerName, eliminatedFromRoll }: OpeningSeatDieProps) {
  const t = useTranslations('DefendTheAttack.opening');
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

  const isRolling = round !== settledRound;
  const showDie = roll && (!eliminatedFromRoll || round !== revealedRound);
  const announcement = roll && !isRolling
    ? t('resultAnnouncement', { name: playerName, value: roll.value, round: roll.round })
    : '';

  return (
    <>
      <span role='status' className='sr-only'>{announcement}</span>
      {showDie && <AnimatedMatchDie key={roll.round} value={roll.value} isRolling={isRolling} />}
    </>
  );
}
