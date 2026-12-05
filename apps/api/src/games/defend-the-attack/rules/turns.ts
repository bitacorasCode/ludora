import {
    applyArmyMoves,
    getReinforcementAllocation,
    MATCH_COMBAT_ERROR_CODES,
    MATCH_TURN_PHASE,
    type MatchArmyMove,
    type MatchCombat,
    type MatchOpening,
    type MatchOpeningPlayer,
} from '@ludora/contracts/games/defend-the-attack';
import { BadRequestException, ConflictException } from '@nestjs/common';

import { type DefendTheAttackMatchState, drawMatchCard } from './match-cards.js';

export const FIRST_COMBAT_ROUND = 1;

export function getTurnOrder(players: MatchOpeningPlayer[], firstPlayerId: string | null) {
    const firstSeat = Math.max(0, players.findIndex((player) => player.memberId === firstPlayerId));
    return [...players.slice(firstSeat), ...players.slice(0, firstSeat)];
}

export function requireCurrentRevision(state: MatchOpening, expectedRevision: number) {
    if (expectedRevision !== state.revision) {
        throw new ConflictException('The match changed. Review the board and try again.', {
            errorCode: MATCH_COMBAT_ERROR_CODES.stateChanged,
        });
    }
}

export function requireCurrentTurn(state: MatchOpening, memberId: string, expectedRevision: number) {
    requireCurrentRevision(state, expectedRevision);

    if (state.combat?.turnMemberId !== memberId) {
        throw new ConflictException('It is not your turn.', { errorCode: MATCH_COMBAT_ERROR_CODES.turnRequired });
    }

    return state.combat;
}

export function requireReinforcementsPlaced(combat: MatchCombat) {
    if (combat.phase === MATCH_TURN_PHASE.reinforcements) {
        throw new ConflictException('Confirm your reinforcements before continuing.', {
            errorCode: MATCH_COMBAT_ERROR_CODES.reinforcementsRequired,
        });
    }
}

export function startArmyMovement(state: DefendTheAttackMatchState, memberId: string, expectedRevision: number): DefendTheAttackMatchState {
    const combat = requireCurrentTurn(state, memberId, expectedRevision);
    requireReinforcementsPlaced(combat);

    if (combat.phase === MATCH_TURN_PHASE.movement) return state;

    return { ...state, revision: state.revision + 1, combat: { ...combat, phase: MATCH_TURN_PHASE.movement } };
}

export function advanceTurn(
    state: DefendTheAttackMatchState, memberId: string, expectedRevision: number, moves: readonly MatchArmyMove[],
): DefendTheAttackMatchState {
    const combat = requireCurrentTurn(state, memberId, expectedRevision);
    requireReinforcementsPlaced(combat);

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

    const turnOrder = getTurnOrder(state.players, state.firstPlayerId);
    const seat = turnOrder.findIndex((player) => player.memberId === memberId);
    const activeMembers = new Set(territories.map((territory) => territory.memberId));
    const isActive = (player: MatchOpeningPlayer) => activeMembers.has(player.memberId);
    const nextInRound = turnOrder.slice(seat + 1).find(isActive);
    const next = nextInRound ?? turnOrder.slice(0, seat).find(isActive);
    const round = next && !nextInRound ? combat.round + 1 : combat.round;
    const phase = next && round > FIRST_COMBAT_ROUND ? MATCH_TURN_PHASE.reinforcements : MATCH_TURN_PHASE.attack;

    return {
        ...state,
        revision: state.revision + 1,
        territories,
        cards: combat.conqueredThisTurn ? drawMatchCard(state.cards, memberId) : state.cards,
        reinforcements: next && phase === MATCH_TURN_PHASE.reinforcements
            ? getReinforcementAllocation(territories, next.memberId, { includeContinentBonuses: true })
            : null,
        combat: { ...combat, turnMemberId: next?.memberId ?? null, phase, round, conqueredThisTurn: false },
    };
}
