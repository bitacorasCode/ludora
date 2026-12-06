import type { TerritoryDeckCardId } from '../cards/territory.js';

export const DEFEND_THE_ATTACK_CONTINENTS: Readonly<{
    'north-america': readonly [
        'alaska', 'california', 'greenland', 'mexico', 'new-york',
        'northwest', 'ottawa', 'quebec', 'vancouver',
    ];
    'south-america': readonly [
        'argentina', 'brazil-paraguay', 'chile-bolivia', 'peru-colombia-venezuela',
    ];
    europe: readonly [
        'germany', 'iceland', 'moscow', 'norway',
        'southwestern-europe', 'ukraine', 'united-kingdom',
    ];
    africa: readonly [
        'algeria-nigeria', 'congo', 'egypt', 'madagascar', 'south-africa', 'sudan',
    ];
    asia: readonly [
        'aral', 'china', 'chita', 'chukotka', 'dudinka', 'india',
        'japan', 'korea', 'middle-east', 'omsk', 'siberia', 'vietnam',
    ];
    oceania: readonly [
        'australia', 'new-zealand', 'papua', 'solomon-islands',
    ];
}>;

export type DefendTheAttackContinentId = keyof typeof DEFEND_THE_ATTACK_CONTINENTS;
export type DefendTheAttackTerritoryId =
    (typeof DEFEND_THE_ATTACK_CONTINENTS)[DefendTheAttackContinentId][number];

export const DEFEND_THE_ATTACK_TERRITORY_IDS: readonly DefendTheAttackTerritoryId[];

export type DefendTheAttackConnection = readonly [
    DefendTheAttackTerritoryId,
    DefendTheAttackTerritoryId,
];

export const DEFEND_THE_ATTACK_LAND_CONNECTIONS: readonly DefendTheAttackConnection[];
export const DEFEND_THE_ATTACK_SEA_CONNECTIONS: readonly DefendTheAttackConnection[];
export function getTerritoryNeighbors(territory: DefendTheAttackTerritoryId | null): Set<DefendTheAttackTerritoryId>;
export const DIE_SIDES: 6;
export const MIN_DIE_VALUE: 1;
export const INITIAL_TERRITORY_ARMIES: 1;
export const LARGE_TROOP_VALUE: 5;
export const MAX_COMBAT_DICE: 3;
export const MIN_TERRITORY_ARMIES: 1;
export const MIN_ARMIES_TO_ATTACK: 2;
export const CONQUEST_TRANSFER_ARMIES: 1;
export const MATCH_TURN_PHASE: Readonly<{ attack: 'attack'; movement: 'movement'; reinforcements: 'reinforcements' }>;
export const MATCH_COMBAT_ERROR_CODES: Readonly<{
    attackInvalid: 'MATCH_ATTACK_INVALID';
    attackPhaseRequired: 'MATCH_ATTACK_PHASE_REQUIRED';
    cardExchangeInvalid: 'MATCH_CARD_EXCHANGE_INVALID';
    cardExchangeUsed: 'MATCH_CARD_EXCHANGE_USED';
    movementInvalid: 'MATCH_MOVEMENT_INVALID';
    movementPhaseRequired: 'MATCH_MOVEMENT_PHASE_REQUIRED';
    reinforcementInvalid: 'MATCH_REINFORCEMENT_INVALID';
    reinforcementPhaseRequired: 'MATCH_REINFORCEMENT_PHASE_REQUIRED';
    reinforcementsRequired: 'MATCH_REINFORCEMENTS_REQUIRED';
    stateChanged: 'MATCH_STATE_CHANGED';
    turnRequired: 'MATCH_TURN_REQUIRED';
}>;
export const MATCH_PLAYER_COLORS: Readonly<Record<MatchPlayerColor, string>>;
export function getReinforcementCount(territoryCount: number): number;
export const CONTINENT_REINFORCEMENTS: Readonly<Record<DefendTheAttackContinentId, number>>;
export const REINFORCEMENT_SOURCE: Readonly<{ cardExchange: 'cardExchange'; continent: 'continent'; territories: 'territories' }>;
export const CARD_EXCHANGE_REWARDS: readonly number[];
export const CARD_EXCHANGE_REWARD_INCREASE: number;
export function getCardExchangeArmies(completedExchanges: number): number;
export function getCardExchangeTerritoryBonuses(
    cards: readonly TerritoryDeckCardId[], territories: readonly MatchTerritory[], memberId: string,
): ReinforcementPlacement[];

type SupplementaryReinforcementSource =
    | { kind: typeof REINFORCEMENT_SOURCE.cardExchange; armies: number }
    | { kind: typeof REINFORCEMENT_SOURCE.continent; continentId: DefendTheAttackContinentId; armies: number };

export type ReinforcementAllocation = {
    total: number;
    sources: [
        { kind: typeof REINFORCEMENT_SOURCE.territories; armies: number },
        ...SupplementaryReinforcementSource[],
    ];
};
export function getReinforcementAllocation(
    territories: readonly MatchTerritory[], memberId: string, options?: { includeContinentBonuses?: boolean },
): ReinforcementAllocation;
export function getRemainingReinforcements(
    allocation: ReinforcementAllocation, additions: ReadonlyMap<DefendTheAttackTerritoryId, number>,
): ReinforcementAllocation;
export function getCombatDiceCounts(attackingArmies: number, defendingArmies: number): { attacker: number; defender: number };
export function getMovableArmyCount(territory: MatchTerritory): number;
export function getArmyMovementRoutes(
    territories: readonly MatchTerritory[], memberId: string, originId: DefendTheAttackTerritoryId,
): Map<DefendTheAttackTerritoryId, readonly DefendTheAttackTerritoryId[]>;
export function applyArmyMoves(territories: MatchTerritory[], memberId: string, moves: readonly MatchArmyMove[]): MatchTerritory[] | null;

export type MatchPlayerColor = 'teal' | 'raspberry' | 'gold' | 'violet' | 'green' | 'blue';

export const MATCH_MISSION_KIND: Readonly<{
    continents: 'continents';
    elimination: 'elimination';
    territories: 'territories';
}>;

export type MatchMission =
    | {
        kind: typeof MATCH_MISSION_KIND.continents;
        continents: [DefendTheAttackContinentId, DefendTheAttackContinentId];
        needsThirdContinent: boolean;
    }
    | {
        kind: typeof MATCH_MISSION_KIND.elimination;
        targetMemberId: string;
        targetColor: MatchPlayerColor;
        fallbackTerritoryCount: number;
    }
    | {
        kind: typeof MATCH_MISSION_KIND.territories;
        count: number;
        minimumArmies: number;
    };

export function getActiveMatchMission(mission: MatchMission, memberId: string, territories: readonly MatchTerritory[]): MatchMission;

export type MatchOpeningPlayer = {
    memberId: string;
    name: string | null;
    guestNumber: number | null;
    color: MatchPlayerColor | null;
    exchangeCount: number;
};

export type MatchOpeningRoll = { memberId: string; round: number; value: number };

export type MatchTerritory = {
    territoryId: DefendTheAttackTerritoryId;
    memberId: string;
    armies: number;
};

export type ReinforcementPlacement = Pick<MatchTerritory, 'territoryId' | 'armies'>;

export type MatchCardExchange = {
    memberId: string;
    revision: number;
    territoryBonuses: ReinforcementPlacement[];
};

export type MatchTerritoryPair = {
    fromTerritoryId: DefendTheAttackTerritoryId;
    toTerritoryId: DefendTheAttackTerritoryId;
};

export type MatchAttackSelection = MatchTerritoryPair;
export type MatchArmyMove = MatchTerritoryPair & { armies: number };

export type MatchAttackSide = { memberId: string; dice: number[]; losses: number };

export type MatchAttackResult = MatchAttackSelection & {
    previousTerritories: [MatchTerritory, MatchTerritory];
    attacker: MatchAttackSide;
    defender: MatchAttackSide;
    conquered: boolean;
    revision: number;
};

export type MatchCombat = {
    turnMemberId: string | null;
    lastAttack: MatchAttackResult | null;
    phase: (typeof MATCH_TURN_PHASE)[keyof typeof MATCH_TURN_PHASE];
    round: number;
    conqueredThisTurn: boolean;
};

export type MatchVictory = {
    memberId: string;
    mission: MatchMission;
    attackRevision: number | null;
};

export type MatchOpening = {
    players: MatchOpeningPlayer[];
    eligibleMemberIds: string[];
    rolls: MatchOpeningRoll[];
    round: number;
    revision: number;
    firstPlayerId: string | null;
    initialPlacementMemberId: string | null;
    reinforcements: ReinforcementAllocation | null;
    lastExchange: MatchCardExchange | null;
    territories: MatchTerritory[];
    combat: MatchCombat | null;
    winner: MatchVictory | null;
};

export type DefendTheAttackMatchView = MatchOpening & {
    cards: { stockCount: number; hand: TerritoryDeckCardId[] };
};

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
