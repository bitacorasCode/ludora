import {
    CONQUEST_TRANSFER_ARMIES,
    getCombatDiceCounts,
    getTerritoryNeighbors,
    MATCH_COMBAT_ERROR_CODES,
    type MatchAttackSelection,
    type MatchOpening,
    MIN_ARMIES_TO_ATTACK,
} from '@ludora/contracts/games/defend-the-attack';
import { BadRequestException, ConflictException } from '@nestjs/common';

import { rollDie } from './dice.js';

export function resolveAttack(
    state: MatchOpening,
    memberId: string,
    expectedRevision: number,
    { fromTerritoryId, toTerritoryId }: MatchAttackSelection,
): MatchOpening {
    const combat = requireCurrentTurn(state, memberId, expectedRevision);
    const origin = state.territories.find(({ territoryId }) => territoryId === fromTerritoryId);
    const target = state.territories.find(({ territoryId }) => territoryId === toTerritoryId);

    if (
        origin?.memberId !== memberId || origin.armies < MIN_ARMIES_TO_ATTACK
        || !target || target.memberId === memberId || !getTerritoryNeighbors(fromTerritoryId).has(toTerritoryId)
    ) {
        throw new BadRequestException('Choose a neighboring enemy territory and an origin with at least two armies.', {
            errorCode: MATCH_COMBAT_ERROR_CODES.attackInvalid,
        });
    }

    const counts = getCombatDiceCounts(origin.armies, target.armies);
    const attackerDice = rollDice(counts.attacker);
    const defenderDice = rollDice(counts.defender);
    const comparisons = Math.min(attackerDice.length, defenderDice.length);
    const defenderLosses = attackerDice.slice(0, comparisons).filter((value, index) => value > defenderDice[index]).length;
    const attackerLosses = comparisons - defenderLosses;
    const conquered = defenderLosses === target.armies;

    const territories = state.territories.map((territory) => {
        if (territory === origin) {
            return { ...origin, armies: origin.armies - attackerLosses - (conquered ? CONQUEST_TRANSFER_ARMIES : 0) };
        }
        if (territory !== target) return territory;

        return conquered
            ? { ...target, memberId, armies: CONQUEST_TRANSFER_ARMIES }
            : { ...target, armies: target.armies - defenderLosses };
    });
    const revision = state.revision + 1;

    return {
        ...state,
        revision,
        territories,
        combat: {
            turnMemberId: conquered && territories.every((territory) => territory.memberId === memberId)
                ? null : combat.turnMemberId,
            lastAttack: {
                fromTerritoryId,
                toTerritoryId,
                attacker: { memberId, dice: attackerDice, losses: attackerLosses },
                defender: { memberId: target.memberId, dice: defenderDice, losses: defenderLosses },
                conquered,
                revision,
            },
        },
    };
}

export function advanceTurn(state: MatchOpening, memberId: string, expectedRevision: number): MatchOpening {
    const combat = requireCurrentTurn(state, memberId, expectedRevision);
    const seat = state.players.findIndex((player) => player.memberId === memberId);
    const activeMembers = new Set(state.territories.map((territory) => territory.memberId));
    const nextSeats = [...state.players.slice(seat + 1), ...state.players.slice(0, seat)];
    const next = nextSeats.find((player) => activeMembers.has(player.memberId));

    return {
        ...state,
        revision: state.revision + 1,
        combat: { ...combat, turnMemberId: next?.memberId ?? null },
    };
}

function requireCurrentTurn(state: MatchOpening, memberId: string, expectedRevision: number) {
    if (expectedRevision !== state.revision) {
        throw new ConflictException('The match changed. Review the board and try again.', {
            errorCode: MATCH_COMBAT_ERROR_CODES.stateChanged,
        });
    }
    if (state.combat?.turnMemberId !== memberId) {
        throw new ConflictException('It is not your turn to attack.', { errorCode: MATCH_COMBAT_ERROR_CODES.turnRequired });
    }

    return state.combat;
}

function rollDice(count: number) {
    return Array.from({ length: count }, rollDie).sort((a, b) => b - a);
}
