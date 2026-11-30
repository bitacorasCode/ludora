import { useEffect, useState } from 'react';

import { getDiceRollDurationMs } from '../../dice-motion';
import { AnimatedMatchDie } from './animated-match-die';

const ELIMINATED_DIE_REVEAL_MS = 450;

type OpeningSeatDieProps = {
  value: number;
  animate: boolean;
  eliminatedFromRoll: boolean;
};

export function OpeningSeatDie({ value, animate, eliminatedFromRoll }: OpeningSeatDieProps) {
  const [isSettled, setIsSettled] = useState(!animate);
  const [hasShownResult, setHasShownResult] = useState(!animate);

  useEffect(() => {
    if (!animate) return;

    const duration = getDiceRollDurationMs();
    const settle = window.setTimeout(() => setIsSettled(true), duration);
    const finish = window.setTimeout(() => setHasShownResult(true), duration + ELIMINATED_DIE_REVEAL_MS);
    return () => {
      window.clearTimeout(settle);
      window.clearTimeout(finish);
    };
  }, [animate]);

  if (eliminatedFromRoll && hasShownResult) return null;

  return <AnimatedMatchDie value={value} isRolling={!isSettled} />;
}
