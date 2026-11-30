'use server';

import type { MatchPlayerColor, ReinforcementPlacement } from '@ludora/contracts/games/defend-the-attack';

import { type RoomViewer, roomViewerSchema } from '@/features/rooms/schema';
import { OPERATION_STATUS } from '@/lib/actions';
import { API_ERROR_CODES } from '@/lib/api/constants';

import { initialPlacementSchema, openingColorSchema, openingRollSchema } from './schema';
import { postDefendTheAttackMove } from './server/match-moves';

const invalidOpeningRequest = {
    status: OPERATION_STATUS.error,
    error: { errorCode: API_ERROR_CODES.invalidRequest },
};

export async function chooseMatchColor(roomId: string, matchId: string, color: MatchPlayerColor, viewer: RoomViewer) {
    const request = openingColorSchema.safeParse({ roomId, matchId, color });
    const member = roomViewerSchema.safeParse(viewer);
    if (!request.success || !member.success) return invalidOpeningRequest;

    const { roomId: room, ...data } = request.data;
    return postDefendTheAttackMove(room, 'color', data, member.data);
}

export async function rollOpeningDie(roomId: string, matchId: string, round: number, viewer: RoomViewer) {
    const request = openingRollSchema.safeParse({ roomId, matchId, round });
    const member = roomViewerSchema.safeParse(viewer);
    if (!request.success || !member.success) return invalidOpeningRequest;

    const { roomId: room, ...data } = request.data;
    return postDefendTheAttackMove(room, 'roll', data, member.data);
}

export async function confirmInitialPlacement(
    roomId: string, matchId: string, placements: ReinforcementPlacement[], viewer: RoomViewer,
) {
    const request = initialPlacementSchema.safeParse({ roomId, matchId, placements });
    const member = roomViewerSchema.safeParse(viewer);
    if (!request.success || !member.success) return invalidOpeningRequest;

    const { roomId: room, ...data } = request.data;
    return postDefendTheAttackMove(room, 'placement', data, member.data);
}
