'use server';

import type { MilDrawSource } from '@ludora/contracts/games/mil';

import { type RoomViewer, roomViewerSchema } from '@/features/rooms/schema';
import { OPERATION_STATUS } from '@/lib/actions';
import { API_ERROR_CODES } from '@/lib/api/constants';

import { discardCardRequestSchema, drawCardsRequestSchema, firstPlayerDrawRequestSchema } from './schema';
import { postMilMove } from './server/mil-moves';

const invalidMilRequest = {
    status: OPERATION_STATUS.error,
    error: { errorCode: API_ERROR_CODES.invalidRequest },
};

export async function drawForFirstPlayer(roomId: string, matchId: string, round: number, viewer: RoomViewer) {
    const request = firstPlayerDrawRequestSchema.safeParse({ roomId, matchId, round });
    const member = roomViewerSchema.safeParse(viewer);
    if (!request.success || !member.success) return invalidMilRequest;

    const { roomId: room, ...data } = request.data;
    return postMilMove(room, 'first-player', data, member.data);
}

export async function drawMilCards(
    roomId: string, matchId: string, expectedRevision: number, source: MilDrawSource, viewer: RoomViewer,
) {
    const request = drawCardsRequestSchema.safeParse({ roomId, matchId, expectedRevision, source });
    const member = roomViewerSchema.safeParse(viewer);
    if (!request.success || !member.success) return invalidMilRequest;

    const { roomId: room, ...data } = request.data;
    return postMilMove(room, 'draw', data, member.data);
}

export async function discardMilCard(
    roomId: string, matchId: string, expectedRevision: number, cardId: string, viewer: RoomViewer,
) {
    const request = discardCardRequestSchema.safeParse({ roomId, matchId, expectedRevision, cardId });
    const member = roomViewerSchema.safeParse(viewer);
    if (!request.success || !member.success) return invalidMilRequest;

    const { roomId: room, ...data } = request.data;
    return postMilMove(room, 'discard', data, member.data);
}
