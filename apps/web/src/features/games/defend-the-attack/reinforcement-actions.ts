'use server';

import type { ReinforcementPlacement } from '@ludora/contracts/games/defend-the-attack';

import { type RoomViewer, roomViewerSchema } from '@/features/rooms/schema';
import { OPERATION_STATUS } from '@/lib/actions';
import { API_ERROR_CODES } from '@/lib/api/constants';

import { reinforcementPlacementSchema } from './schema';
import { postDefendTheAttackMove } from './server/match-moves';

export async function confirmReinforcements(
    roomId: string, matchId: string, expectedRevision: number, placements: ReinforcementPlacement[], viewer: RoomViewer,
) {
    const request = reinforcementPlacementSchema.safeParse({ roomId, matchId, expectedRevision, placements });
    const member = roomViewerSchema.safeParse(viewer);
    if (!request.success || !member.success) {
        return { status: OPERATION_STATUS.error, error: { errorCode: API_ERROR_CODES.invalidRequest } };
    }

    const { roomId: room, ...data } = request.data;
    return postDefendTheAttackMove(room, 'placement', data, member.data);
}
