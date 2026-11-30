const DICE_ROLL_DURATION_MS = 900;

export const diceRollStyle = { '--roll-duration': `${DICE_ROLL_DURATION_MS}ms` };

export function getDiceRollDurationMs() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : DICE_ROLL_DURATION_MS;
}
