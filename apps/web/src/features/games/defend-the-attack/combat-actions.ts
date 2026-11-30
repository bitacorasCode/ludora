'use server';

import type { MatchArmyMove, MatchAttackSelection } from '@ludora/contracts/games/defend-the-attack';

import { type RoomViewer, roomViewerSchema } from '@/features/rooms/schema';
import { OPERATION_STATUS } from '@/lib/actions';
import { API_ERROR_CODES } from '@/lib/api/constants';

import { attackRequestSchema, endTurnRequestSchema, turnRequestSchema } from './schema';
import { postDefendTheAttackMove } from './server/match-moves';

const invalidCombatRequest = {
    status: OPERATION_STATUS.error,
    error: { errorCode: API_ERROR_CODES.invalidRequest },
};

export async function attackTerritory(
    roomId: string,
    matchId: string,
    expectedRevision: number,
    selection: MatchAttackSelection,
    viewer: RoomViewer,
) {
    const request = attackRequestSchema.safeParse({ ...selection, roomId, matchId, expectedRevision });
    const member = roomViewerSchema.safeParse(viewer);
    if (!request.success || !member.success) return invalidCombatRequest;

    const { roomId: room, ...data } = request.data;
    return postDefendTheAttackMove(room, 'attack', data, member.data);
}

export async function startArmyMovement(roomId: string, matchId: string, expectedRevision: number, viewer: RoomViewer) {
    const request = turnRequestSchema.safeParse({ roomId, matchId, expectedRevision });
    const member = roomViewerSchema.safeParse(viewer);
    if (!request.success || !member.success) return invalidCombatRequest;

    const { roomId: room, ...data } = request.data;
    return postDefendTheAttackMove(room, 'turn/movement', data, member.data);
}

export async function finishCombatTurn(
    roomId: string, matchId: string, expectedRevision: number, moves: readonly MatchArmyMove[], viewer: RoomViewer,
) {
    const request = endTurnRequestSchema.safeParse({ roomId, matchId, expectedRevision, moves });
    const member = roomViewerSchema.safeParse(viewer);
    if (!request.success || !member.success) return invalidCombatRequest;

    const { roomId: room, ...data } = request.data;
    return postDefendTheAttackMove(room, 'turn/end', data, member.data);
}
