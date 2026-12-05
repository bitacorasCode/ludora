import 'server-only';

import type { z } from 'zod';

import { OPERATION_STATUS } from '@/lib/actions';
import { API_ERROR_CODES } from '@/lib/api/constants';

import { type RoomViewer, roomViewerSchema } from '../schema';

type MatchMoveRequest = { roomId: string; matchId: string };

const INVALID_MATCH_MOVE = {
    status: OPERATION_STATUS.error,
    error: { errorCode: API_ERROR_CODES.invalidRequest },
} as const;

/**
 * Validates a move and the viewer, then hands the room and the rest of the request
 * to `post`. Invalid input never reaches the API.
 */
export async function sendValidatedMatchMove<TSchema extends z.ZodType<MatchMoveRequest>, TResult>(
    requestSchema: TSchema,
    request: z.input<TSchema>,
    viewer: RoomViewer,
    post: (roomId: string, payload: Omit<z.output<TSchema>, 'roomId'>, viewer: RoomViewer) => Promise<TResult>,
) {
    const parsedRequest = requestSchema.safeParse(request);
    const member = roomViewerSchema.safeParse(viewer);
    if (!parsedRequest.success || !member.success) return INVALID_MATCH_MOVE;

    const { roomId, ...payload } = parsedRequest.data;
    return post(roomId, payload, member.data);
}
