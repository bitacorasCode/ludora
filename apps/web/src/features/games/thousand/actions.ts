'use server';

import type { ThousandDrawSource } from '@ludora/contracts/games/thousand';

import { type RoomViewer, roomViewerSchema } from '@/features/rooms/schema';
import { OPERATION_STATUS } from '@/lib/actions';
import { API_ERROR_CODES } from '@/lib/api/constants';

import {
    addToMeldRequestSchema,
    discardCardRequestSchema,
    drawCardsRequestSchema,
    firstPlayerDrawRequestSchema,
    initialMeldRequestSchema,
    layDownGroupRequestSchema,
} from './schema';
import { postThousandMove } from './server/thousand-moves';

const invalidThousandRequest = {
    status: OPERATION_STATUS.error,
    error: { errorCode: API_ERROR_CODES.invalidRequest },
};

export async function drawForFirstPlayer(roomId: string, matchId: string, round: number, viewer: RoomViewer) {
    const request = firstPlayerDrawRequestSchema.safeParse({ roomId, matchId, round });
    const member = roomViewerSchema.safeParse(viewer);
    if (!request.success || !member.success) return invalidThousandRequest;

    const { roomId: room, ...data } = request.data;
    return postThousandMove(room, 'first-player', data, member.data);
}

export async function drawThousandCards(
    roomId: string, matchId: string, expectedRevision: number, source: ThousandDrawSource, viewer: RoomViewer,
) {
    const request = drawCardsRequestSchema.safeParse({ roomId, matchId, expectedRevision, source });
    const member = roomViewerSchema.safeParse(viewer);
    if (!request.success || !member.success) return invalidThousandRequest;

    const { roomId: room, ...data } = request.data;
    return postThousandMove(room, 'draw', data, member.data);
}

export async function discardThousandCard(
    roomId: string, matchId: string, expectedRevision: number, cardId: string, viewer: RoomViewer,
) {
    const request = discardCardRequestSchema.safeParse({ roomId, matchId, expectedRevision, cardId });
    const member = roomViewerSchema.safeParse(viewer);
    if (!request.success || !member.success) return invalidThousandRequest;

    const { roomId: room, ...data } = request.data;
    return postThousandMove(room, 'discard', data, member.data);
}

export async function layDownInitialThousandMeld(
    roomId: string, matchId: string, expectedRevision: number, groups: string[][], viewer: RoomViewer,
) {
    const request = initialMeldRequestSchema.safeParse({ roomId, matchId, expectedRevision, groups });
    const member = roomViewerSchema.safeParse(viewer);
    if (!request.success || !member.success) return invalidThousandRequest;

    const { roomId: room, ...data } = request.data;
    return postThousandMove(room, 'meld/initial', data, member.data);
}

export async function layDownThousandGroup(
    roomId: string, matchId: string, expectedRevision: number, cardIds: string[], viewer: RoomViewer,
) {
    const request = layDownGroupRequestSchema.safeParse({ roomId, matchId, expectedRevision, cardIds });
    const member = roomViewerSchema.safeParse(viewer);
    if (!request.success || !member.success) return invalidThousandRequest;

    const { roomId: room, ...data } = request.data;
    return postThousandMove(room, 'meld/group', data, member.data);
}

export async function addToThousandMeld(
    roomId: string, matchId: string, expectedRevision: number, meldId: string, cardIds: string[], viewer: RoomViewer,
) {
    const request = addToMeldRequestSchema.safeParse({ roomId, matchId, expectedRevision, meldId, cardIds });
    const member = roomViewerSchema.safeParse(viewer);
    if (!request.success || !member.success) return invalidThousandRequest;

    const { roomId: room, ...data } = request.data;
    return postThousandMove(room, 'meld/add', data, member.data);
}
