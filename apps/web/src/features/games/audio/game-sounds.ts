// Placeholder clips until the recorded ones replace them under the same names.
export const GAME_SOUND = {
  turnStart: '/sounds/turn-start.wav',
} as const;

export type GameSound = (typeof GAME_SOUND)[keyof typeof GAME_SOUND];
