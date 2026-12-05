import { THOUSAND_MATCH_PHASE, type ThousandMatchView } from '@ludora/contracts/games/thousand';

import type { ThousandTurnState } from './turn-state';

/** Where the match stands for the viewer, combining the server's phase, the turn, and the deal on screen. */
export const THOUSAND_STAGE = {
  firstPlayerDraw: 'first-player-draw',
  firstPlayerReveal: 'first-player-reveal',
  dealing: 'dealing',
  viewerDraw: 'viewer-draw',
  viewerPlay: 'viewer-play',
  otherTurn: 'other-turn',
  finished: 'finished',
} as const;

export type ThousandStage =
  | { kind: typeof THOUSAND_STAGE.firstPlayerDraw; isTie: boolean; canDraw: boolean }
  | { kind: typeof THOUSAND_STAGE.firstPlayerReveal; firstPlayerId: string | null }
  | { kind: typeof THOUSAND_STAGE.dealing; dealerId: string | null }
  | { kind: typeof THOUSAND_STAGE.viewerDraw }
  | {
    kind: typeof THOUSAND_STAGE.viewerPlay;
    isFirstLap: boolean;
    hasLaidDown: boolean;
    laidDownThisTurn: boolean;
    canExtend: boolean;
  }
  | { kind: typeof THOUSAND_STAGE.otherTurn; playerId: string | null }
  | { kind: typeof THOUSAND_STAGE.finished; winnerId: string | null };

type StageOptions = {
  match: ThousandMatchView;
  turnState: ThousandTurnState;
  /** True during the pause that shows everyone's first-player card. */
  isRevealingFirstPlayer: boolean;
  isDealing: boolean;
};

export function getThousandStage({ match, turnState, isRevealingFirstPlayer, isDealing }: StageOptions): ThousandStage {
  if (match.phase === THOUSAND_MATCH_PHASE.finished) {
    return { kind: THOUSAND_STAGE.finished, winnerId: match.winnerId };
  }
  if (turnState.isFirstPlayerDraw) {
    return {
      kind: THOUSAND_STAGE.firstPlayerDraw,
      isTie: match.firstPlayerDraw.round > 1,
      canDraw: turnState.canDrawForFirstPlayer,
    };
  }
  if (isRevealingFirstPlayer) return { kind: THOUSAND_STAGE.firstPlayerReveal, firstPlayerId: match.firstPlayerId };
  if (isDealing) return { kind: THOUSAND_STAGE.dealing, dealerId: match.dealerId };
  if (turnState.canDraw) return { kind: THOUSAND_STAGE.viewerDraw };
  if (turnState.isPlayStep) {
    const { isFirstLap, hasLaidDown, laidDownThisTurn, canExtend } = turnState;
    return { kind: THOUSAND_STAGE.viewerPlay, isFirstLap, hasLaidDown, laidDownThisTurn, canExtend };
  }

  return { kind: THOUSAND_STAGE.otherTurn, playerId: match.turn?.memberId ?? null };
}

const PLAYING_STAGES: ReadonlySet<ThousandStage['kind']> = new Set([
  THOUSAND_STAGE.viewerDraw,
  THOUSAND_STAGE.viewerPlay,
  THOUSAND_STAGE.otherTurn,
]);

/** True once the deal is over and turns are being played. */
export function isThousandPlayingStage(stage: ThousandStage) {
  return PLAYING_STAGES.has(stage.kind);
}
