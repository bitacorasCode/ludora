import 'server-only';

import { THOUSAND_GAME_ID } from '@ludora/contracts/games';
import type { ThousandMovePath } from '@ludora/contracts/games/thousand';
import type { z } from 'zod';

import { type RoomViewer } from '@/features/rooms/schema';
import { sendValidatedMatchMove } from '@/features/rooms/server/match-move-request';
import { postMatchAction } from '@/features/rooms/server/rooms-api';

import { thousandMatchViewSchema } from '../schema';

type ThousandMoveRequest = { roomId: string; matchId: string };

/** Validates a Thousand move, sends it, and returns the table as the viewer may see it. */
export function sendThousandMove<TSchema extends z.ZodType<ThousandMoveRequest>>(
    path: ThousandMovePath,
    requestSchema: TSchema,
    request: z.input<TSchema>,
    viewer: RoomViewer,
) {
    return sendValidatedMatchMove(requestSchema, request, viewer, (roomId, payload, member) => postMatchAction(
        { roomId, gameId: THOUSAND_GAME_ID, action: path }, payload, member, thousandMatchViewSchema,
    ));
}
