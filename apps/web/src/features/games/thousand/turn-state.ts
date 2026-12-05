import {
  isThousandFirstLap,
  THOUSAND_MATCH_PHASE,
  THOUSAND_TURN_STEP,
  type ThousandMatchView,
} from '@ludora/contracts/games/thousand';

export type ThousandTurnState = ReturnType<typeof getThousandTurnState>;

/** What the viewer may do right now, following the same rules the server checks. */
export function getThousandTurnState(match: ThousandMatchView, memberId: string) {
  const { firstPlayerDraw, turn } = match;
  const isFirstPlayerDraw = match.phase === THOUSAND_MATCH_PHASE.firstPlayerDraw;
  const canDrawForFirstPlayer = isFirstPlayerDraw && firstPlayerDraw.eligibleMemberIds.includes(memberId)
    && !firstPlayerDraw.draws.some((draw) => draw.memberId === memberId && draw.round === firstPlayerDraw.round);
  const isViewerTurn = turn?.memberId === memberId;
  const canDraw = isViewerTurn && turn.step === THOUSAND_TURN_STEP.draw;
  const isPlayStep = isViewerTurn && turn.step === THOUSAND_TURN_STEP.play;
  const laidDownTurn = match.players.find((player) => player.memberId === memberId)?.laidDownTurn ?? null;
  const isFirstLap = isThousandFirstLap(match.turnNumber, match.players.length);
  const hasLaidDown = laidDownTurn !== null;
  const laidDownThisTurn = laidDownTurn === match.turnNumber;

  return {
    isFirstPlayerDraw,
    canDrawForFirstPlayer,
    canDraw,
    isPlayStep,
    isFirstLap,
    hasLaidDown,
    laidDownThisTurn,
    // The first lay-down waits for the second lap; new groups and additions wait for the next turn.
    canLayDownInitial: isPlayStep && !hasLaidDown && !isFirstLap,
    canExtend: isPlayStep && hasLaidDown && !laidDownThisTurn,
  };
}
