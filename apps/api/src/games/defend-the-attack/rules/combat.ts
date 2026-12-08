import {
    type AttackSelection,
    CONQUEST_TRANSFER_ARMIES,
    DEFEND_THE_ATTACK_ERROR_CODES,
    DEFEND_THE_ATTACK_TURN_STEP,
    getCombatDiceCounts,
    getTerritoryNeighbors,
    MIN_ARMIES_TO_ATTACK,
} from '@ludora/contracts/games/defend-the-attack';
import { BadRequestException, ConflictException } from '@nestjs/common';

import { captureHand } from './cards.js';
import { rollDie } from './dice.js';
import type { DefendTheAttackMatchState } from './match-state.js';
import { requireCurrentTurn, requireReinforcementsPlaced } from './turns.js';

export function resolveAttack(
    state: DefendTheAttackMatchState,
    memberId: string,
    expectedRevision: number,
    { fromTerritoryId, toTerritoryId }: AttackSelection,
): DefendTheAttackMatchState {
    const turn = requireCurrentTurn(state, memberId, expectedRevision);
    requireReinforcementsPlaced(turn);

    if (turn.step !== DEFEND_THE_ATTACK_TURN_STEP.attack) {
        throw new ConflictException('The attack step has ended for this turn.', {
            errorCode: DEFEND_THE_ATTACK_ERROR_CODES.attackStepRequired,
        });
    }

    const origin = state.territories.find(({ territoryId }) => territoryId === fromTerritoryId);
    const target = state.territories.find(({ territoryId }) => territoryId === toTerritoryId);

    if (
        origin?.memberId !== memberId || origin.armies < MIN_ARMIES_TO_ATTACK
        || !target || target.memberId === memberId || !getTerritoryNeighbors(fromTerritoryId).has(toTerritoryId)
    ) {
        throw new BadRequestException('Choose a neighboring enemy territory and an origin with at least two armies.', {
            errorCode: DEFEND_THE_ATTACK_ERROR_CODES.attackInvalid,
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
    const defenderEliminated = conquered && territories.every((territory) => territory.memberId !== target.memberId);

    return {
        ...state,
        revision,
        territories,
        cards: defenderEliminated ? captureHand(state.cards, target.memberId, memberId) : state.cards,
        turn: { ...turn, conqueredThisTurn: turn.conqueredThisTurn || conquered },
        lastAttack: {
            previousTerritories: [origin, target],
            fromTerritoryId,
            toTerritoryId,
            attacker: { memberId, dice: attackerDice, losses: attackerLosses },
            defender: { memberId: target.memberId, dice: defenderDice, losses: defenderLosses },
            conquered,
            revision,
        },
    };
}

function rollDice(count: number) {
    return Array.from({ length: count }, rollDie).sort((a, b) => b - a);
}
