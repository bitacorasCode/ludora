// Placeholder clips until the recorded ones replace them under the same names.
export const GAME_SOUND = {
  turnStart: '/sounds/turn-start.wav',
  diceRoll1: '/sounds/dice-roll-1.wav',
  diceRoll2: '/sounds/dice-roll-2.wav',
  diceRoll3: '/sounds/dice-roll-3.wav',
  diceSettle: '/sounds/dice-settle.wav',
  tokenPlace: '/sounds/token-place.wav',
  tokenAdjust: '/sounds/token-adjust.wav',
  tokenConfirm: '/sounds/token-confirm.wav',
  cardDraw: '/sounds/card-draw.wav',
  cardExchange: '/sounds/card-exchange.wav',
  victory: '/sounds/victory.wav',
  matchOver: '/sounds/match-over.wav',
} as const;

export type GameSound = (typeof GAME_SOUND)[keyof typeof GAME_SOUND];

const DICE_ROLL_SOUNDS = [GAME_SOUND.diceRoll1, GAME_SOUND.diceRoll2, GAME_SOUND.diceRoll3];

/** Varies the roll between recordings so repeated rolls do not sound identical. */
export function getDiceRollSound(rollNumber: number) {
  return DICE_ROLL_SOUNDS[rollNumber % DICE_ROLL_SOUNDS.length];
}
