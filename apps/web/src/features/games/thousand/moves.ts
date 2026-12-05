import type { ThousandDrawSource } from '@ludora/contracts/games/thousand';

/** Moves the viewer can send, used to show progress on the button that started one. */
export const THOUSAND_MOVE = {
  addToMeld: 'add-to-meld',
  discard: 'discard',
  draw: 'draw',
  firstPlayerDraw: 'first-player-draw',
  layDownGroup: 'lay-down-group',
  layDownInitial: 'lay-down-initial',
} as const;

type ThousandMove = (typeof THOUSAND_MOVE)[keyof typeof THOUSAND_MOVE];

/** A move in progress. Draws and additions also say which pile or group they target. */
export type PendingThousandMove =
  | { move: typeof THOUSAND_MOVE.draw; source: ThousandDrawSource }
  | { move: typeof THOUSAND_MOVE.addToMeld; meldId: string }
  | { move: Exclude<ThousandMove, typeof THOUSAND_MOVE.draw | typeof THOUSAND_MOVE.addToMeld> };

export type ThousandPendingState = ReturnType<typeof getThousandPendingState>;

/** Which button shows progress. Every move button stays disabled while `isSubmitting`. */
export function getThousandPendingState(move: PendingThousandMove | null) {
  return {
    isSubmitting: move !== null,
    drawSource: move?.move === THOUSAND_MOVE.draw ? move.source : null,
    meldId: move?.move === THOUSAND_MOVE.addToMeld ? move.meldId : null,
    isDrawingFirstPlayer: move?.move === THOUSAND_MOVE.firstPlayerDraw,
    isDiscarding: move?.move === THOUSAND_MOVE.discard,
    isLayingDownGroup: move?.move === THOUSAND_MOVE.layDownGroup,
    isLayingDownInitial: move?.move === THOUSAND_MOVE.layDownInitial,
  };
}
