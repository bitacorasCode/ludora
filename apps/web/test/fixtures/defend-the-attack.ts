import {
  DEFEND_THE_ATTACK_MATCH_PHASE,
  DEFEND_THE_ATTACK_TURN_STEP,
  type DefendTheAttackMatchView,
  type DefendTheAttackPlayer,
  type DefendTheAttackTurn,
} from '@ludora/contracts/games/defend-the-attack';

export const VIEWER = 'member-ana';
export const OPPONENT = 'member-bruno';

const players: DefendTheAttackPlayer[] = [
  { memberId: VIEWER, name: 'Ana', guestNumber: null, color: 'teal', exchangeCount: 0 },
  { memberId: OPPONENT, name: 'Bruno', guestNumber: null, color: 'raspberry', exchangeCount: 0 },
];

export function createTurn(overrides: Partial<DefendTheAttackTurn> = {}): DefendTheAttackTurn {
  return { memberId: VIEWER, step: DEFEND_THE_ATTACK_TURN_STEP.attack, round: 2, conqueredThisTurn: false, ...overrides };
}

/** The viewer's view of a match in its turns phase, with the viewer attacking. */
export function createMatchView(overrides: Partial<DefendTheAttackMatchView> = {}): DefendTheAttackMatchView {
  return {
    phase: DEFEND_THE_ATTACK_MATCH_PHASE.turns,
    revision: 10,
    players,
    openingRoll: { round: 1, eligibleMemberIds: [], rolls: [] },
    firstPlayerId: VIEWER,
    turn: createTurn(),
    reinforcements: null,
    territories: [],
    lastAttack: null,
    lastExchange: null,
    winner: null,
    cards: { stockCount: 40, hand: [] },
    mission: null,
    ...overrides,
  };
}
