import {
    type BoardTerritory,
    DEFEND_THE_ATTACK_ERROR_CODES,
    DEFEND_THE_ATTACK_MATCH_PHASE,
    DEFEND_THE_ATTACK_TURN_STEP,
    getReinforcementAllocation,
    getRemainingReinforcements,
    type ReinforcementAllocation,
    type ReinforcementPlacement,
} from '@ludora/contracts/games/defend-the-attack';
import { BadRequestException, ConflictException } from '@nestjs/common';

import type { DefendTheAttackMatchState } from './match-state.js';
import { FIRST_TURN_ROUND, requireCurrentTurn } from './turns.js';

/**
 * Places the current player's reinforcements. During initial placement the turn then
 * passes around the table once; afterwards the player continues with attacks.
 */
export function recordReinforcementPlacement(
    state: DefendTheAttackMatchState,
    memberId: string,
    expectedRevision: number,
    placements: readonly ReinforcementPlacement[],
): DefendTheAttackMatchState {
    const turn = requireCurrentTurn(state, memberId, expectedRevision);
    if (turn.step !== DEFEND_THE_ATTACK_TURN_STEP.reinforcements) {
        throw new ConflictException('Reinforcements are placed at the start of the turn.', {
            errorCode: DEFEND_THE_ATTACK_ERROR_CODES.reinforcementStepRequired,
        });
    }

    const territories = applyReinforcements(state.territories, memberId, placements, state.reinforcements);
    const placed = { ...state, territories, reinforcements: null, revision: state.revision + 1 };

    if (state.phase !== DEFEND_THE_ATTACK_MATCH_PHASE.initialPlacement) {
        return { ...placed, turn: { ...turn, step: DEFEND_THE_ATTACK_TURN_STEP.attack } };
    }

    const seat = state.players.findIndex((player) => player.memberId === memberId);
    const nextMemberId = state.players[(seat + 1) % state.players.length].memberId;

    if (nextMemberId === state.firstPlayerId) {
        return {
            ...placed,
            phase: DEFEND_THE_ATTACK_MATCH_PHASE.turns,
            turn: { memberId: nextMemberId, step: DEFEND_THE_ATTACK_TURN_STEP.attack, round: FIRST_TURN_ROUND, conqueredThisTurn: false },
        };
    }

    return {
        ...placed,
        reinforcements: getReinforcementAllocation(territories, nextMemberId),
        turn: { ...turn, memberId: nextMemberId },
    };
}

function applyReinforcements(
    territories: BoardTerritory[],
    memberId: string,
    placements: readonly ReinforcementPlacement[],
    allocation: ReinforcementAllocation | null,
): BoardTerritory[] {
    const owned = new Set(territories.filter((territory) => territory.memberId === memberId).map(({ territoryId }) => territoryId));
    const additions = new Map(placements.map(({ territoryId, armies }) => [territoryId, armies]));
    const remaining = allocation && getRemainingReinforcements(allocation, additions);

    if (
        !remaining
        || remaining.sources.some(({ armies }) => armies !== 0)
        || additions.size !== placements.length
        || placements.some(({ territoryId }) => !owned.has(territoryId))
    ) {
        throw new BadRequestException('Place all reinforcements in your own territories and each continent bonus within its continent.', {
            errorCode: DEFEND_THE_ATTACK_ERROR_CODES.reinforcementInvalid,
        });
    }

    return territories.map((territory) => ({
        ...territory,
        armies: territory.armies + (additions.get(territory.territoryId) ?? 0),
    }));
}
