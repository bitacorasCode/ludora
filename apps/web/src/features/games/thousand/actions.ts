'use server';

import { THOUSAND_MOVE_PATH } from '@ludora/contracts/games/thousand';
import type { z } from 'zod';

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

export async function drawForFirstPlayer(request: z.input<typeof firstPlayerDrawRequestSchema>, viewer: RoomViewer) {
    return sendThousandMove(THOUSAND_MOVE_PATH.firstPlayerDraw, firstPlayerDrawRequestSchema, request, viewer);
}

export async function drawThousandCards(request: z.input<typeof drawCardsRequestSchema>, viewer: RoomViewer) {
    return sendThousandMove(THOUSAND_MOVE_PATH.draw, drawCardsRequestSchema, request, viewer);
}

export async function discardThousandCard(request: z.input<typeof discardCardRequestSchema>, viewer: RoomViewer) {
    return sendThousandMove(THOUSAND_MOVE_PATH.discard, discardCardRequestSchema, request, viewer);
}

export async function layDownInitialThousandMeld(request: z.input<typeof initialMeldRequestSchema>, viewer: RoomViewer) {
    return sendThousandMove(THOUSAND_MOVE_PATH.layDownInitial, initialMeldRequestSchema, request, viewer);
}

export async function layDownThousandGroup(request: z.input<typeof layDownGroupRequestSchema>, viewer: RoomViewer) {
    return sendThousandMove(THOUSAND_MOVE_PATH.layDownGroup, layDownGroupRequestSchema, request, viewer);
}

export async function addToThousandMeld(request: z.input<typeof addToMeldRequestSchema>, viewer: RoomViewer) {
    return sendThousandMove(THOUSAND_MOVE_PATH.addToMeld, addToMeldRequestSchema, request, viewer);
}
