import { getInitialReinforcementCount, MATCH_TURN_PHASE, type MatchOpening, type ReinforcementPlacement } from '@ludora/contracts/games/defend-the-attack';
import { ROOM_ERROR_CODES } from '@ludora/contracts/rooms';
import { BadRequestException, ConflictException } from '@nestjs/common';

export function recordInitialPlacement(
    opening: MatchOpening,
    memberId: string,
    placements: readonly ReinforcementPlacement[],
): MatchOpening {
    if (opening.initialPlacementMemberId !== memberId) {
        throw new ConflictException('It is not your turn to place reinforcements.', { errorCode: ROOM_ERROR_CODES.matchPlacementTurn });
    }

    const owned = new Set(opening.territories.filter((territory) => territory.memberId === memberId).map(({ territoryId }) => territoryId));
    const additions = new Map(placements.map(({ territoryId, armies }) => [territoryId, armies]));
    const total = placements.reduce((sum, { armies }) => sum + armies, 0);

    if (
        total !== getInitialReinforcementCount(owned.size)
        || additions.size !== placements.length
        || placements.some(({ territoryId }) => !owned.has(territoryId))
    ) {
        throw new BadRequestException('Place all assigned reinforcements in your own territories.', {
            errorCode: ROOM_ERROR_CODES.matchPlacementInvalid,
        });
    }

    const seat = opening.players.findIndex((player) => player.memberId === memberId);
    const nextMemberId = opening.players[(seat + 1) % opening.players.length].memberId;
    const placementComplete = nextMemberId === opening.firstPlayerId;

    return {
        ...opening,
        territories: opening.territories.map((territory) => ({
            ...territory,
            armies: territory.armies + (additions.get(territory.territoryId) ?? 0),
        })),
        initialPlacementMemberId: placementComplete ? null : nextMemberId,
        combat: placementComplete
            ? { turnMemberId: nextMemberId, lastAttack: null, phase: MATCH_TURN_PHASE.attack, conqueredThisTurn: false }
            : null,
        revision: opening.revision + 1,
    };
}
