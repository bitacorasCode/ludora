import {
  DEFEND_THE_ATTACK_MATCH_PHASE,
  DEFEND_THE_ATTACK_TURN_STEP,
  type DefendTheAttackMatchView,
  type DefendTheAttackVictory,
  REINFORCEMENT_SOURCE,
  TERRITORY_CARD_SET_SIZE,
} from '@ludora/contracts/games/defend-the-attack';

/** Where the match stands for the viewer: what they can do now, or whom they are waiting for. */
export const DEFEND_THE_ATTACK_STAGE = {
  chooseColor: 'choose-color',
  waitingForColors: 'waiting-for-colors',
  openingRoll: 'opening-roll',
  viewerPlacement: 'viewer-placement',
  otherPlacement: 'other-placement',
  viewerAttack: 'viewer-attack',
  viewerMovement: 'viewer-movement',
  otherTurn: 'other-turn',
  finished: 'finished',
} as const;

export type DefendTheAttackStage =
  | { kind: typeof DEFEND_THE_ATTACK_STAGE.chooseColor }
  | { kind: typeof DEFEND_THE_ATTACK_STAGE.waitingForColors }
  | { kind: typeof DEFEND_THE_ATTACK_STAGE.openingRoll; isTie: boolean; canRoll: boolean }
  | { kind: typeof DEFEND_THE_ATTACK_STAGE.viewerPlacement; canExchangeCards: boolean }
  | { kind: typeof DEFEND_THE_ATTACK_STAGE.otherPlacement; playerId: string; armies: number }
  | { kind: typeof DEFEND_THE_ATTACK_STAGE.viewerAttack; conqueredThisTurn: boolean }
  | { kind: typeof DEFEND_THE_ATTACK_STAGE.viewerMovement; conqueredThisTurn: boolean }
  | {
    kind: typeof DEFEND_THE_ATTACK_STAGE.otherTurn;
    playerId: string;
    step: typeof DEFEND_THE_ATTACK_TURN_STEP.attack | typeof DEFEND_THE_ATTACK_TURN_STEP.movement;
  }
  /** `winner` is null when the last player standing had no mission left to complete. */
  | { kind: typeof DEFEND_THE_ATTACK_STAGE.finished; winner: DefendTheAttackVictory | null };

export type DefendTheAttackStageKind = DefendTheAttackStage['kind'];

export function getDefendTheAttackStage(match: DefendTheAttackMatchView, memberId: string): DefendTheAttackStage {
  switch (match.phase) {
    case DEFEND_THE_ATTACK_MATCH_PHASE.colors: {
      const needsColor = match.players.some((player) => player.memberId === memberId && player.color === null);
      return { kind: needsColor ? DEFEND_THE_ATTACK_STAGE.chooseColor : DEFEND_THE_ATTACK_STAGE.waitingForColors };
    }
    case DEFEND_THE_ATTACK_MATCH_PHASE.openingRoll: {
      const { round, eligibleMemberIds, rolls } = match.openingRoll;
      const hasRolled = rolls.some((roll) => roll.memberId === memberId && roll.round === round);
      return { kind: DEFEND_THE_ATTACK_STAGE.openingRoll, isTie: round > 1, canRoll: eligibleMemberIds.includes(memberId) && !hasRolled };
    }
    case DEFEND_THE_ATTACK_MATCH_PHASE.initialPlacement:
    case DEFEND_THE_ATTACK_MATCH_PHASE.turns:
      return getTurnStage(match, memberId);
    case DEFEND_THE_ATTACK_MATCH_PHASE.finished:
      return { kind: DEFEND_THE_ATTACK_STAGE.finished, winner: match.winner };
  }
}

function getTurnStage(match: DefendTheAttackMatchView, memberId: string): DefendTheAttackStage {
  const { turn } = match;
  if (!turn) return { kind: DEFEND_THE_ATTACK_STAGE.finished, winner: match.winner };

  const isViewerTurn = turn.memberId === memberId;

  switch (turn.step) {
    case DEFEND_THE_ATTACK_TURN_STEP.reinforcements:
      return isViewerTurn
        ? { kind: DEFEND_THE_ATTACK_STAGE.viewerPlacement, canExchangeCards: canExchangeCards(match) }
        : { kind: DEFEND_THE_ATTACK_STAGE.otherPlacement, playerId: turn.memberId, armies: match.reinforcements?.total ?? 0 };
    case DEFEND_THE_ATTACK_TURN_STEP.attack:
      return isViewerTurn
        ? { kind: DEFEND_THE_ATTACK_STAGE.viewerAttack, conqueredThisTurn: turn.conqueredThisTurn }
        : { kind: DEFEND_THE_ATTACK_STAGE.otherTurn, playerId: turn.memberId, step: turn.step };
    case DEFEND_THE_ATTACK_TURN_STEP.movement:
      return isViewerTurn
        ? { kind: DEFEND_THE_ATTACK_STAGE.viewerMovement, conqueredThisTurn: turn.conqueredThisTurn }
        : { kind: DEFEND_THE_ATTACK_STAGE.otherTurn, playerId: turn.memberId, step: turn.step };
  }
}

/** Cards are exchanged once per turn, before placing reinforcements, and never during initial placement. */
function canExchangeCards({ phase, reinforcements, cards }: DefendTheAttackMatchView) {
  const alreadyExchanged = reinforcements?.sources.some(({ kind }) => kind === REINFORCEMENT_SOURCE.cardExchange);
  return phase === DEFEND_THE_ATTACK_MATCH_PHASE.turns && !alreadyExchanged && cards.hand.length >= TERRITORY_CARD_SET_SIZE;
}
