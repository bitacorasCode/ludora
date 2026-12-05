import 'server-only';

import { DEFEND_THE_ATTACK_GAME_ID } from '@ludora/contracts/games';
import type { DefendTheAttackMovePath } from '@ludora/contracts/games/defend-the-attack';
import type { z } from 'zod';

import { type RoomViewer } from '@/features/rooms/schema';
import { sendValidatedMatchMove } from '@/features/rooms/server/match-move-request';
import { postMatchAction } from '@/features/rooms/server/rooms-api';

import { defendTheAttackMatchViewSchema } from '../schema';

type DefendTheAttackMoveRequest = { roomId: string; matchId: string };

/** Validates a Defend The Attack move, sends it, and returns the updated board. */
export function sendDefendTheAttackMove<TSchema extends z.ZodType<DefendTheAttackMoveRequest>>(
    path: DefendTheAttackMovePath,
    requestSchema: TSchema,
    request: z.input<TSchema>,
    viewer: RoomViewer,
) {
    return sendValidatedMatchMove(requestSchema, request, viewer, (roomId, payload, member) => postMatchAction(
        { roomId, gameId: DEFEND_THE_ATTACK_GAME_ID, action: path }, payload, member, defendTheAttackMatchViewSchema,
    ));
}
