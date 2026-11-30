/** Moves the viewer can send, used to show progress on the button that started one. */
export const THOUSAND_MOVE = {
  addToMeld: 'add-to-meld',
  discard: 'discard',
  draw: 'draw',
  firstPlayerDraw: 'first-player-draw',
  layDownGroup: 'lay-down-group',
  layDownInitial: 'lay-down-initial',
} as const;

export type ThousandMove = (typeof THOUSAND_MOVE)[keyof typeof THOUSAND_MOVE];

/** A move in progress. `targetId` tells apart buttons for the same move, such as a draw source or a meld. */
export type PendingThousandMove = {
  move: ThousandMove;
  targetId?: string;
};
