import {
    DEFEND_THE_ATTACK_ERROR_CODES,
    DEFEND_THE_ATTACK_MATCH_PHASE,
    DEFEND_THE_ATTACK_TERRITORY_IDS,
    DEFEND_THE_ATTACK_TURN_STEP,
    type DefendTheAttackColor,
    type DefendTheAttackPlayer,
    getReinforcementAllocation,
    INITIAL_TERRITORY_ARMIES,
} from '@ludora/contracts/games/defend-the-attack';
import { ConflictException } from '@nestjs/common';

import type { RoomMatchSetup } from '../../../rooms/room-moderation.service.js';
import { shuffle } from '../../shared/shuffle.js';
import { createMatchCards } from './cards.js';
import { rollDie } from './dice.js';
import type { DefendTheAttackMatchState } from './match-state.js';
import { dealMissions } from './missions.js';
import { getTurnOrder, INITIAL_PLACEMENT_ROUND } from './turns.js';

const FIRST_OPENING_ROUND = 1;
const INITIAL_REVISION = 0;

export function createDefendTheAttackMatch(players: RoomMatchSetup['players']): DefendTheAttackMatchState {
    return {
        phase: DEFEND_THE_ATTACK_MATCH_PHASE.colors,
        revision: INITIAL_REVISION,
        players: players.map((player) => ({ ...player, color: null, exchangeCount: 0 })),
        openingRoll: { round: FIRST_OPENING_ROUND, eligibleMemberIds: [], rolls: [] },
        firstPlayerId: null,
        turn: null,
        reinforcements: null,
        territories: [],
        lastAttack: null,
        lastExchange: null,
        winner: null,
        cards: createMatchCards(),
        missions: {},
    };
}

/** Reserves a color. Once every player has one, missions are dealt and the opening roll starts. */
export function chooseColor(state: DefendTheAttackMatchState, memberId: string, color: DefendTheAttackColor): DefendTheAttackMatchState {
    const player = state.players.find((entry) => entry.memberId === memberId);

    if (!player || player.color === color) return state;
    if (state.phase !== DEFEND_THE_ATTACK_MATCH_PHASE.colors || player.color !== null) {
        throw new ConflictException('Your color is already reserved.', { errorCode: DEFEND_THE_ATTACK_ERROR_CODES.colorLocked });
    }
    if (state.players.some((entry) => entry.color === color)) {
        throw new ConflictException('This color has already been reserved.', { errorCode: DEFEND_THE_ATTACK_ERROR_CODES.colorTaken });
    }

    const players = state.players.map((entry) => entry === player ? { ...entry, color } : entry);
    const next = { ...state, players, revision: state.revision + 1 };

    if (players.some((entry) => entry.color === null)) return next;

    return {
        ...next,
        phase: DEFEND_THE_ATTACK_MATCH_PHASE.openingRoll,
        openingRoll: { ...state.openingRoll, eligibleMemberIds: players.map((entry) => entry.memberId) },
        missions: dealMissions(players),
    };
}

/** Records a die roll. Tied leaders roll again; a single leader goes first and territories are dealt. */
export function recordOpeningRoll(state: DefendTheAttackMatchState, memberId: string, round: number): DefendTheAttackMatchState {
    const { openingRoll } = state;

    if (
        state.phase !== DEFEND_THE_ATTACK_MATCH_PHASE.openingRoll
        || round !== openingRoll.round
        || !openingRoll.eligibleMemberIds.includes(memberId)
        || openingRoll.rolls.some((roll) => roll.memberId === memberId && roll.round === round)
    ) return state;

    const rolls = [
        ...openingRoll.rolls.filter((roll) => roll.memberId !== memberId),
        { memberId, round, value: rollDie() },
    ];
    const next = { ...state, revision: state.revision + 1, openingRoll: { ...openingRoll, rolls } };
    const roundRolls = rolls.filter((roll) => roll.round === round);

    if (roundRolls.length < openingRoll.eligibleMemberIds.length) return next;

    const highest = Math.max(...roundRolls.map((roll) => roll.value));
    const leaders = roundRolls.filter((roll) => roll.value === highest);

    if (leaders.length > 1) {
        return { ...next, openingRoll: { round: round + 1, eligibleMemberIds: leaders.map((roll) => roll.memberId), rolls } };
    }

    const firstPlayerId = leaders[0].memberId;
    const territories = dealTerritories(state.players, firstPlayerId);

    return {
        ...next,
        phase: DEFEND_THE_ATTACK_MATCH_PHASE.initialPlacement,
        openingRoll: { ...next.openingRoll, eligibleMemberIds: [] },
        firstPlayerId,
        territories,
        reinforcements: getReinforcementAllocation(territories, firstPlayerId),
        turn: {
            memberId: firstPlayerId,
            step: DEFEND_THE_ATTACK_TURN_STEP.reinforcements,
            round: INITIAL_PLACEMENT_ROUND,
            conqueredThisTurn: false,
        },
    };
}

function dealTerritories(players: DefendTheAttackPlayer[], firstPlayerId: string) {
    const shuffled = shuffle(DEFEND_THE_ATTACK_TERRITORY_IDS);
    const turnOrder = getTurnOrder(players, firstPlayerId);
    const perPlayer = Math.floor(shuffled.length / turnOrder.length);
    const evenlyDealtCount = turnOrder.length - shuffled.length % turnOrder.length;
    let dealtCount = 0;

    return turnOrder.flatMap(({ memberId }, index) => {
        const count = index < evenlyDealtCount ? perPlayer : perPlayer + 1;
        const owned = shuffled.slice(dealtCount, dealtCount + count);
        dealtCount += count;

        return owned.map((territoryId) => ({ territoryId, memberId, armies: INITIAL_TERRITORY_ARMIES }));
    });
}
