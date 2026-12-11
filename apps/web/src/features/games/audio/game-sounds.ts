// Placeholder clips until the recorded ones replace them under the same names.
export const GAME_SOUND = {
  turnStart: '/sounds/turn-start.wav',
  cardDraw: '/sounds/card-draw.wav',
  cardExchange: '/sounds/card-exchange.wav',
  victory: '/sounds/victory.wav',
  matchOver: '/sounds/match-over.wav',
} as const;

export type GameSound = (typeof GAME_SOUND)[keyof typeof GAME_SOUND];
