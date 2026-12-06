import type { CardExchange, TerritoryDeckCardId } from './cards.js';
import type { AttackResult, BoardTerritory } from './combat.js';
import type { DefendTheAttackMission, DefendTheAttackVictory } from './missions.js';
import type { ReinforcementAllocation } from './reinforcements.js';

export const DEFEND_THE_ATTACK_MATCH_PHASE: Readonly<{
    colors: 'colors';
    openingRoll: 'opening-roll';
    initialPlacement: 'initial-placement';
    turns: 'turns';
    finished: 'finished';
}>;
export type DefendTheAttackMatchPhase = (typeof DEFEND_THE_ATTACK_MATCH_PHASE)[keyof typeof DEFEND_THE_ATTACK_MATCH_PHASE];

export const DEFEND_THE_ATTACK_TURN_STEP: Readonly<{ reinforcements: 'reinforcements'; attack: 'attack'; movement: 'movement' }>;
export type DefendTheAttackTurnStep = (typeof DEFEND_THE_ATTACK_TURN_STEP)[keyof typeof DEFEND_THE_ATTACK_TURN_STEP];

export type DefendTheAttackColor = 'teal' | 'raspberry' | 'gold' | 'violet' | 'green' | 'blue';
export const DEFEND_THE_ATTACK_COLORS: Readonly<Record<DefendTheAttackColor, string>>;

export const DEFEND_THE_ATTACK_ERROR_CODES: Readonly<{
    attackInvalid: 'DEFEND_THE_ATTACK_ATTACK_INVALID';
    attackStepRequired: 'DEFEND_THE_ATTACK_ATTACK_STEP_REQUIRED';
    cardExchangeInvalid: 'DEFEND_THE_ATTACK_CARD_EXCHANGE_INVALID';
    cardExchangeUsed: 'DEFEND_THE_ATTACK_CARD_EXCHANGE_USED';
    colorLocked: 'DEFEND_THE_ATTACK_COLOR_LOCKED';
    colorTaken: 'DEFEND_THE_ATTACK_COLOR_TAKEN';
    movementInvalid: 'DEFEND_THE_ATTACK_MOVEMENT_INVALID';
    movementStepRequired: 'DEFEND_THE_ATTACK_MOVEMENT_STEP_REQUIRED';
    reinforcementInvalid: 'DEFEND_THE_ATTACK_REINFORCEMENT_INVALID';
    reinforcementStepRequired: 'DEFEND_THE_ATTACK_REINFORCEMENT_STEP_REQUIRED';
    reinforcementsRequired: 'DEFEND_THE_ATTACK_REINFORCEMENTS_REQUIRED';
    stateChanged: 'DEFEND_THE_ATTACK_STATE_CHANGED';
    turnRequired: 'DEFEND_THE_ATTACK_TURN_REQUIRED';
}>;

export const DEFEND_THE_ATTACK_MOVE_PATH: Readonly<{
    chooseColor: 'color';
    rollOpeningDie: 'roll';
    placeReinforcements: 'placement';
    exchangeCards: 'cards/exchange';
    attack: 'attack';
    endTurn: 'turn/end';
    startArmyMovement: 'turn/movement';
}>;
export type DefendTheAttackMovePath = (typeof DEFEND_THE_ATTACK_MOVE_PATH)[keyof typeof DEFEND_THE_ATTACK_MOVE_PATH];

export type DefendTheAttackPlayer = {
    memberId: string;
    name: string | null;
    guestNumber: number | null;
    color: DefendTheAttackColor | null;
    exchangeCount: number;
};

export type OpeningDieRoll = { memberId: string; round: number; value: number };

/** Rolls for the first player. Tied leaders roll again in the next round. */
export type OpeningRoll = {
    round: number;
    /** Players who still roll in `round`. */
    eligibleMemberIds: string[];
    rolls: OpeningDieRoll[];
};

/** Whose turn it is. Initial placement uses the same shape with the `reinforcements` step. */
export type DefendTheAttackTurn = {
    memberId: string;
    step: DefendTheAttackTurnStep;
    round: number;
    conqueredThisTurn: boolean;
};

/** The part of the match every player sees. */
export type DefendTheAttackSharedState = {
    phase: DefendTheAttackMatchPhase;
    revision: number;
    /** Seating order. */
    players: DefendTheAttackPlayer[];
    openingRoll: OpeningRoll;
    firstPlayerId: string | null;
    turn: DefendTheAttackTurn | null;
    /** Armies the current player still has to place. */
    reinforcements: ReinforcementAllocation | null;
    territories: BoardTerritory[];
    lastAttack: AttackResult | null;
    lastExchange: CardExchange | null;
    winner: DefendTheAttackVictory | null;
};

/** The match as one player sees it. */
export type DefendTheAttackMatchView = DefendTheAttackSharedState & {
    cards: { stockCount: number; hand: TerritoryDeckCardId[] };
    mission: DefendTheAttackMission | null;
};
