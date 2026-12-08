import {
    applyArmyMoves,
    type ArmyMove,
    DEFEND_THE_ATTACK_ERROR_CODES,
    DEFEND_THE_ATTACK_MATCH_PHASE,
    DEFEND_THE_ATTACK_TURN_STEP,
    type DefendTheAttackPlayer,
    type DefendTheAttackSharedState,
    type DefendTheAttackTurn,
    getReinforcementAllocation,
} from '@ludora/contracts/games/defend-the-attack';
import { BadRequestException, ConflictException } from '@nestjs/common';

import { drawMatchCard } from './cards.js';
import type { DefendTheAttackMatchState } from './match-state.js';

/** Initial placement happens before the first round of turns. */
export const INITIAL_PLACEMENT_ROUND = 0;
export const FIRST_TURN_ROUND = 1;

export function getTurnOrder(players: readonly DefendTheAttackPlayer[], firstPlayerId: string | null) {
    const firstSeat = Math.max(0, players.findIndex((player) => player.memberId === firstPlayerId));
    return [...players.slice(firstSeat), ...players.slice(0, firstSeat)];
}

export function requireCurrentRevision(state: DefendTheAttackSharedState, expectedRevision: number) {
    if (expectedRevision !== state.revision) {
        throw new ConflictException('The match changed. Review the board and try again.', {
            errorCode: DEFEND_THE_ATTACK_ERROR_CODES.stateChanged,
        });
    }
}

export function requireCurrentTurn(state: DefendTheAttackSharedState, memberId: string, expectedRevision: number) {
    requireCurrentRevision(state, expectedRevision);

    if (state.turn?.memberId !== memberId) {
        throw new ConflictException('It is not your turn.', { errorCode: DEFEND_THE_ATTACK_ERROR_CODES.turnRequired });
    }

    return state.turn;
}

export function requireReinforcementsPlaced(turn: DefendTheAttackTurn) {
    if (turn.step === DEFEND_THE_ATTACK_TURN_STEP.reinforcements) {
        throw new ConflictException('Confirm your reinforcements before continuing.', {
            errorCode: DEFEND_THE_ATTACK_ERROR_CODES.reinforcementsRequired,
        });
    }
}

export function startArmyMovement(state: DefendTheAttackMatchState, memberId: string, expectedRevision: number): DefendTheAttackMatchState {
    const turn = requireCurrentTurn(state, memberId, expectedRevision);
    requireReinforcementsPlaced(turn);

    if (turn.step === DEFEND_THE_ATTACK_TURN_STEP.movement) return state;

    return { ...state, revision: state.revision + 1, turn: { ...turn, step: DEFEND_THE_ATTACK_TURN_STEP.movement } };
}

export function advanceTurn(
    state: DefendTheAttackMatchState, memberId: string, expectedRevision: number, moves: readonly ArmyMove[],
): DefendTheAttackMatchState {
    const turn = requireCurrentTurn(state, memberId, expectedRevision);
    requireReinforcementsPlaced(turn);

    if (moves.length && turn.step !== DEFEND_THE_ATTACK_TURN_STEP.movement) {
        throw new ConflictException('Enter the movement step before moving armies.', {
            errorCode: DEFEND_THE_ATTACK_ERROR_CODES.movementStepRequired,
        });
    }

    const territories = applyArmyMoves(state.territories, memberId, moves);
    if (!territories) {
        throw new BadRequestException('Move armies along a route you own and leave at least one army at the origin.', {
            errorCode: DEFEND_THE_ATTACK_ERROR_CODES.movementInvalid,
        });
    }

    const turnOrder = getTurnOrder(state.players, state.firstPlayerId);
    const seat = turnOrder.findIndex((player) => player.memberId === memberId);
    const activeMembers = new Set(territories.map((territory) => territory.memberId));
    const isActive = (player: DefendTheAttackPlayer) => activeMembers.has(player.memberId);
    const nextInRound = turnOrder.slice(seat + 1).find(isActive);
    const next = nextInRound ?? turnOrder.slice(0, seat).find(isActive);
    const ended = {
        ...state,
        revision: state.revision + 1,
        territories,
        cards: turn.conqueredThisTurn ? drawMatchCard(state.cards, memberId) : state.cards,
        reinforcements: null,
    };

    // Conquering the last enemy territory already wins the match, so another player always remains.
    // This only guards against an inconsistent state.
    if (!next) return { ...ended, phase: DEFEND_THE_ATTACK_MATCH_PHASE.finished, turn: null };

    const round = nextInRound ? turn.round : turn.round + 1;
    if (round === FIRST_TURN_ROUND) {
        return { ...ended, turn: { memberId: next.memberId, step: DEFEND_THE_ATTACK_TURN_STEP.attack, round, conqueredThisTurn: false } };
    }

    return {
        ...ended,
        reinforcements: getReinforcementAllocation(territories, next.memberId, { includeContinentBonuses: true }),
        turn: { memberId: next.memberId, step: DEFEND_THE_ATTACK_TURN_STEP.reinforcements, round, conqueredThisTurn: false },
    };
}
