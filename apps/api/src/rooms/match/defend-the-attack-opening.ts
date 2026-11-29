import { randomInt } from 'node:crypto';

import {
    DEFEND_THE_ATTACK_TERRITORY_IDS,
    INITIAL_TERRITORY_ARMIES,
    type MatchOpening,
    type MatchOpeningPlayer,
    type MatchPlayerColor,
    OPENING_DIE_SIDES,
} from '@ludora/contracts/games/defend-the-attack';
import { ROOM_ERROR_CODES } from '@ludora/contracts/rooms';
import { ConflictException } from '@nestjs/common';

const FIRST_ROUND = 1;
const INITIAL_REVISION = 0;
const MIN_DIE_VALUE = 1;

export function createOpening(players: Omit<MatchOpeningPlayer, 'color'>[]): MatchOpening {
    return {
        players: players.map((player) => ({ ...player, color: null })),
        eligibleMemberIds: [],
        rolls: [],
        round: FIRST_ROUND,
        revision: INITIAL_REVISION,
        firstPlayerId: null,
        initialPlacementMemberId: null,
        territories: [],
    };
}

export function chooseOpeningColor(opening: MatchOpening, memberId: string, color: MatchPlayerColor): MatchOpening {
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

export function recordOpeningRoll(opening: MatchOpening, memberId: string, round: number): MatchOpening {
    if (
        opening.firstPlayerId
        || round !== opening.round
        || !opening.eligibleMemberIds.includes(memberId)
        || opening.rolls.some((roll) => roll.memberId === memberId && roll.round === round)
    ) return opening;

    const rolls = [
        ...opening.rolls.filter((roll) => roll.memberId !== memberId),
        { memberId, round, value: randomInt(MIN_DIE_VALUE, OPENING_DIE_SIDES + 1) },
    ];
    const next = { ...opening, rolls, revision: opening.revision + 1 };
    const roundRolls = rolls.filter((roll) => roll.round === round);

    if (roundRolls.length < opening.eligibleMemberIds.length) return next;

    const highest = Math.max(...roundRolls.map((roll) => roll.value));
    const leaders = roundRolls.filter((roll) => roll.value === highest);

    if (leaders.length > 1) {
        return {
            ...next,
            rolls: leaders,
            round: round + 1,
            eligibleMemberIds: leaders.map((roll) => roll.memberId),
        };
    }

    const firstPlayerId = leaders[0].memberId;

    return {
        ...next,
        firstPlayerId,
        initialPlacementMemberId: firstPlayerId,
        eligibleMemberIds: [],
        territories: dealTerritories(opening.players, firstPlayerId),
    };
}

function dealTerritories(players: MatchOpeningPlayer[], firstPlayerId: string) {
    const shuffled = [...DEFEND_THE_ATTACK_TERRITORY_IDS];

    for (let i = shuffled.length - 1; i > 0; i -= 1) {
        const other = randomInt(i + 1);
        [shuffled[i], shuffled[other]] = [shuffled[other], shuffled[i]];
    }

    const firstIndex = players.findIndex(({ memberId }) => memberId === firstPlayerId);
    const turnOrder = [...players.slice(firstIndex), ...players.slice(0, firstIndex)];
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
