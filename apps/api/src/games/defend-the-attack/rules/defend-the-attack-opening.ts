import {
    DEFEND_THE_ATTACK_TERRITORY_IDS,
    getReinforcementAllocation,
    INITIAL_TERRITORY_ARMIES,
    type MatchOpeningPlayer,
    type MatchPlayerColor,
} from '@ludora/contracts/games/defend-the-attack';
import { ROOM_ERROR_CODES } from '@ludora/contracts/rooms';
import { ConflictException } from '@nestjs/common';

import { shuffle } from '../../shared/shuffle.js';
import { rollDie } from './dice.js';
import { createMatchCards, type DefendTheAttackMatchState } from './match-cards.js';
import { getTurnOrder } from './turns.js';

const FIRST_ROUND = 1;
const INITIAL_REVISION = 0;

export function createOpening(players: Omit<MatchOpeningPlayer, 'color' | 'exchangeCount'>[]): DefendTheAttackMatchState {
    return {
        players: players.map((player) => ({ ...player, color: null, exchangeCount: 0 })),
        eligibleMemberIds: [],
        rolls: [],
        round: FIRST_ROUND,
        revision: INITIAL_REVISION,
        firstPlayerId: null,
        initialPlacementMemberId: null,
        reinforcements: null,
        lastExchange: null,
        territories: [],
        combat: null,
        winner: null,
        cards: createMatchCards(),
    };
}

export function chooseOpeningColor(opening: DefendTheAttackMatchState, memberId: string, color: MatchPlayerColor): DefendTheAttackMatchState {
    const player = opening.players.find((entry) => entry.memberId === memberId);

    if (!player || player.color === color) return opening;
    if (player.color !== null) {
        throw new ConflictException('Your color is already reserved.', { errorCode: ROOM_ERROR_CODES.matchColorLocked });
    }
    if (opening.players.some((entry) => entry.color === color)) {
        throw new ConflictException('This color has already been reserved.', { errorCode: ROOM_ERROR_CODES.matchColorTaken });
    }

    const players = opening.players.map((entry) => entry === player ? { ...entry, color } : entry);
    const ready = players.every((entry) => entry.color !== null);

    return {
        ...opening,
        players,
        eligibleMemberIds: ready ? players.map((entry) => entry.memberId) : [],
        revision: opening.revision + 1,
    };
}

export function recordOpeningRoll(opening: DefendTheAttackMatchState, memberId: string, round: number): DefendTheAttackMatchState {
    if (
        opening.firstPlayerId
        || round !== opening.round
        || !opening.eligibleMemberIds.includes(memberId)
        || opening.rolls.some((roll) => roll.memberId === memberId && roll.round === round)
    ) return opening;

    const rolls = [
        ...opening.rolls.filter((roll) => roll.memberId !== memberId),
        { memberId, round, value: rollDie() },
    ];
    const next = { ...opening, rolls, revision: opening.revision + 1 };
    const roundRolls = rolls.filter((roll) => roll.round === round);

    if (roundRolls.length < opening.eligibleMemberIds.length) return next;

    const highest = Math.max(...roundRolls.map((roll) => roll.value));
    const leaders = roundRolls.filter((roll) => roll.value === highest);

    if (leaders.length > 1) {
        return {
            ...next,
            round: round + 1,
            eligibleMemberIds: leaders.map((roll) => roll.memberId),
        };
    }

    const firstPlayerId = leaders[0].memberId;
    const territories = dealTerritories(opening.players, firstPlayerId);

    return {
        ...next,
        firstPlayerId,
        initialPlacementMemberId: firstPlayerId,
        eligibleMemberIds: [],
        territories,
        reinforcements: getReinforcementAllocation(territories, firstPlayerId),
    };
}

function dealTerritories(players: MatchOpeningPlayer[], firstPlayerId: string) {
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
