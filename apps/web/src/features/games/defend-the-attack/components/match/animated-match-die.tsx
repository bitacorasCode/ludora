import './animated-match-die.css';

import { DIE_SIDES, MIN_DIE_VALUE } from '@ludora/contracts/games/defend-the-attack';
import { type ComponentProps, type CSSProperties, useEffect, useState } from 'react';

import { diceRollStyle, getDiceRollDurationMs } from '../../dice-motion';
import { MatchDie } from './match-die';

const FACE_CHANGE_INTERVAL_MS = 160;

type AnimatedMatchDieProps = ComponentProps<typeof MatchDie> & {
  isRolling: boolean;
  faceOffset?: number;
};

export function AnimatedMatchDie({ value, isRolling, faceOffset = 0, ...props }: AnimatedMatchDieProps) {
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    if (!isRolling || !getDiceRollDurationMs()) return;

    const timer = window.setInterval(() => setFrame((current) => current + 1), FACE_CHANGE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [isRolling]);

  const face = isRolling ? (value + faceOffset + frame) % DIE_SIDES + MIN_DIE_VALUE : value;

  return (
    <div aria-hidden={isRolling || undefined} data-board-die-rolling={isRolling || undefined}
      style={isRolling ? diceRollStyle as CSSProperties : undefined}>
      <MatchDie value={face} {...props} />
    </div>
  );
}
