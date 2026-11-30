import 'server-only';

import { MIL_GAME_ID } from '@ludora/contracts/games';

import { type RoomViewer } from '@/features/rooms/schema';
import { postMatchAction } from '@/features/rooms/server/rooms-api';

import { milMatchViewSchema } from '../schema';

/** Sends a Mil move and returns the table as the viewer may see it. */
export function postMilMove(
    roomId: string,
    action: string,
    payload: { matchId: string } & Record<string, unknown>,
    viewer: RoomViewer,
) {
    return postMatchAction({ roomId, gameId: MIL_GAME_ID, action }, payload, viewer, milMatchViewSchema);
}
