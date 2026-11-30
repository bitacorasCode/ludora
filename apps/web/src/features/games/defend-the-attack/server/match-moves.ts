import 'server-only';

import { DEFEND_THE_ATTACK_GAME_ID } from '@ludora/contracts/games';

import { type RoomViewer } from '@/features/rooms/schema';
import { postMatchAction } from '@/features/rooms/server/rooms-api';

import { matchOpeningSchema } from '../schema';

/** Sends a Defend The Attack move and returns the updated board. */
export function postDefendTheAttackMove(
    roomId: string,
    action: string,
    payload: { matchId: string } & Record<string, unknown>,
    viewer: RoomViewer,
) {
    return postMatchAction({ roomId, gameId: DEFEND_THE_ATTACK_GAME_ID, action }, payload, viewer, matchOpeningSchema);
}
