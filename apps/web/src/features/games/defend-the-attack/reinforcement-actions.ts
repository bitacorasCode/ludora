'use server';

import { DEFEND_THE_ATTACK_MOVE_PATH, type ReinforcementPlacement } from '@ludora/contracts/games/defend-the-attack';

import type { RoomViewer } from '@/features/rooms/schema';

import { reinforcementPlacementSchema } from './schema';
import { sendDefendTheAttackMove } from './server/match-moves';

export async function confirmReinforcements(
    roomId: string, matchId: string, expectedRevision: number, placements: ReinforcementPlacement[], viewer: RoomViewer,
) {
    return sendDefendTheAttackMove(DEFEND_THE_ATTACK_MOVE_PATH.placeReinforcements, reinforcementPlacementSchema,
        { roomId, matchId, expectedRevision, placements }, viewer);
}
