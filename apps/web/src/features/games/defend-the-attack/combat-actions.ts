'use server';

import type { MatchAttackSelection } from '@ludora/contracts/games/defend-the-attack';

import { type RoomViewer, roomViewerSchema } from '@/features/rooms/schema';
import { postMatchState } from '@/features/rooms/server/rooms-api';
import { OPERATION_STATUS } from '@/lib/actions';
import { API_ERROR_CODES } from '@/lib/api/constants';

import { attackRequestSchema, endTurnRequestSchema } from './schema';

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
    return postMatchState(room, 'attack', data, member.data);
}

export async function finishCombatTurn(roomId: string, matchId: string, expectedRevision: number, viewer: RoomViewer) {
    const request = endTurnRequestSchema.safeParse({ roomId, matchId, expectedRevision });
    const member = roomViewerSchema.safeParse(viewer);
    if (!request.success || !member.success) return invalidCombatRequest;

    const { roomId: room, ...data } = request.data;
    return postMatchState(room, 'turn/end', data, member.data);
}
