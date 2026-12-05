import {
    getReinforcementAllocation,
    getRemainingReinforcements,
    MATCH_COMBAT_ERROR_CODES,
    MATCH_TURN_PHASE,
    type MatchTerritory,
    type ReinforcementAllocation,
    type ReinforcementPlacement,
} from '@ludora/contracts/games/defend-the-attack';
import { BadRequestException, ConflictException } from '@nestjs/common';

import type { DefendTheAttackMatchState } from './match-cards.js';
import { FIRST_COMBAT_ROUND, requireCurrentRevision, requireCurrentTurn } from './turns.js';

export function recordReinforcementPlacement(
    opening: DefendTheAttackMatchState,
    memberId: string,
    expectedRevision: number,
    placements: readonly ReinforcementPlacement[],
): DefendTheAttackMatchState {
    if (opening.combat) {
        const combat = requireCurrentTurn(opening, memberId, expectedRevision);
        if (combat.phase !== MATCH_TURN_PHASE.reinforcements) {
            throw new ConflictException('Reinforcements are placed at the start of the turn.', {
                errorCode: MATCH_COMBAT_ERROR_CODES.reinforcementPhaseRequired,
            });
        }

        return {
            ...opening,
            territories: applyReinforcements(opening.territories, memberId, placements, opening.reinforcements),
            reinforcements: null,
            combat: { ...combat, phase: MATCH_TURN_PHASE.attack },
            revision: opening.revision + 1,
        };
    }

    requireCurrentRevision(opening, expectedRevision);
    if (opening.initialPlacementMemberId !== memberId) {
        throw new ConflictException('It is not your turn to place reinforcements.', {
            errorCode: MATCH_COMBAT_ERROR_CODES.turnRequired,
        });
    }

    const territories = applyReinforcements(opening.territories, memberId, placements, opening.reinforcements);
    const seat = opening.players.findIndex((player) => player.memberId === memberId);
    const nextMemberId = opening.players[(seat + 1) % opening.players.length].memberId;
    const placementComplete = nextMemberId === opening.firstPlayerId;

    return {
        ...opening,
        territories,
        initialPlacementMemberId: placementComplete ? null : nextMemberId,
        reinforcements: placementComplete ? null : getReinforcementAllocation(territories, nextMemberId),
        combat: placementComplete ? {
            turnMemberId: nextMemberId,
            lastAttack: null,
            phase: MATCH_TURN_PHASE.attack,
            round: FIRST_COMBAT_ROUND,
            conqueredThisTurn: false,
        } : null,
        revision: opening.revision + 1,
    };
}

function applyReinforcements(
    territories: MatchTerritory[],
    memberId: string,
    placements: readonly ReinforcementPlacement[],
    allocation: ReinforcementAllocation | null,
): MatchTerritory[] {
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
            errorCode: MATCH_COMBAT_ERROR_CODES.reinforcementInvalid,
        });
    }

    return territories.map((territory) => ({
        ...territory,
        armies: territory.armies + (additions.get(territory.territoryId) ?? 0),
    }));
}
