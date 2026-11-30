import {
    applyArmyMoves,
    MATCH_COMBAT_ERROR_CODES,
    MATCH_TURN_PHASE,
    type MatchArmyMove,
    type MatchOpening,
} from '@ludora/contracts/games/defend-the-attack';
import { BadRequestException, ConflictException } from '@nestjs/common';

export function requireCurrentTurn(state: MatchOpening, memberId: string, expectedRevision: number) {
    if (expectedRevision !== state.revision) {
        throw new ConflictException('The match changed. Review the board and try again.', {
            errorCode: MATCH_COMBAT_ERROR_CODES.stateChanged,
        });
    }
    if (state.combat?.turnMemberId !== memberId) {
        throw new ConflictException('It is not your turn.', { errorCode: MATCH_COMBAT_ERROR_CODES.turnRequired });
    }

    return state.combat;
}

export function startArmyMovement(state: MatchOpening, memberId: string, expectedRevision: number): MatchOpening {
    const combat = requireCurrentTurn(state, memberId, expectedRevision);
    if (combat.phase === MATCH_TURN_PHASE.movement) return state;

    return { ...state, revision: state.revision + 1, combat: { ...combat, phase: MATCH_TURN_PHASE.movement } };
}

export function advanceTurn(
    state: MatchOpening, memberId: string, expectedRevision: number, moves: readonly MatchArmyMove[],
): MatchOpening {
    const combat = requireCurrentTurn(state, memberId, expectedRevision);
    if (moves.length && combat.phase !== MATCH_TURN_PHASE.movement) {
        throw new ConflictException('Enter the movement phase before moving armies.', {
            errorCode: MATCH_COMBAT_ERROR_CODES.movementPhaseRequired,
        });
    }

    const territories = applyArmyMoves(state.territories, memberId, moves);
    if (!territories) {
        throw new BadRequestException('Move armies along a route you own and leave at least one army at the origin.', {
            errorCode: MATCH_COMBAT_ERROR_CODES.movementInvalid,
        });
    }

    const seat = state.players.findIndex((player) => player.memberId === memberId);
    const activeMembers = new Set(territories.map((territory) => territory.memberId));
    const nextSeats = [...state.players.slice(seat + 1), ...state.players.slice(0, seat)];
    const next = nextSeats.find((player) => activeMembers.has(player.memberId));

    return {
        ...state,
        revision: state.revision + 1,
        territories,
        combat: { ...combat, turnMemberId: next?.memberId ?? null, phase: MATCH_TURN_PHASE.attack, conqueredThisTurn: false },
    };
}
