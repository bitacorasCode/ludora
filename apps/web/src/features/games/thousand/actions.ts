'use server';

import { THOUSAND_MOVE_PATH, type ThousandDrawSource } from '@ludora/contracts/games/thousand';

import type { RoomViewer } from '@/features/rooms/schema';

import {
    addToMeldRequestSchema,
    discardCardRequestSchema,
    drawCardsRequestSchema,
    firstPlayerDrawRequestSchema,
    initialMeldRequestSchema,
    layDownGroupRequestSchema,
} from './schema';
import { sendThousandMove } from './server/thousand-moves';

export async function drawForFirstPlayer(roomId: string, matchId: string, round: number, viewer: RoomViewer) {
    return sendThousandMove(THOUSAND_MOVE_PATH.firstPlayerDraw, firstPlayerDrawRequestSchema,
        { roomId, matchId, round }, viewer);
}

export async function drawThousandCards(
    roomId: string, matchId: string, expectedRevision: number, source: ThousandDrawSource, viewer: RoomViewer,
) {
    return sendThousandMove(THOUSAND_MOVE_PATH.draw, drawCardsRequestSchema,
        { roomId, matchId, expectedRevision, source }, viewer);
}

export async function discardThousandCard(
    roomId: string, matchId: string, expectedRevision: number, cardId: string, viewer: RoomViewer,
) {
    return sendThousandMove(THOUSAND_MOVE_PATH.discard, discardCardRequestSchema,
        { roomId, matchId, expectedRevision, cardId }, viewer);
}

export async function layDownInitialThousandMeld(
    roomId: string, matchId: string, expectedRevision: number, groups: string[][], viewer: RoomViewer,
) {
    return sendThousandMove(THOUSAND_MOVE_PATH.layDownInitial, initialMeldRequestSchema,
        { roomId, matchId, expectedRevision, groups }, viewer);
}

export async function layDownThousandGroup(
    roomId: string, matchId: string, expectedRevision: number, cardIds: string[], viewer: RoomViewer,
) {
    return sendThousandMove(THOUSAND_MOVE_PATH.layDownGroup, layDownGroupRequestSchema,
        { roomId, matchId, expectedRevision, cardIds }, viewer);
}

export async function addToThousandMeld(
    roomId: string, matchId: string, expectedRevision: number, meldId: string, cardIds: string[], viewer: RoomViewer,
) {
    return sendThousandMove(THOUSAND_MOVE_PATH.addToMeld, addToMeldRequestSchema,
        { roomId, matchId, expectedRevision, meldId, cardIds }, viewer);
}
