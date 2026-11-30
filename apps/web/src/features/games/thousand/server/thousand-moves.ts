import 'server-only';

import { THOUSAND_GAME_ID } from '@ludora/contracts/games';

import { type RoomViewer } from '@/features/rooms/schema';
import { postMatchAction } from '@/features/rooms/server/rooms-api';

import { thousandMatchViewSchema } from '../schema';

/** Sends a Thousand move and returns the table as the viewer may see it. */
export function postThousandMove(
    roomId: string,
    action: string,
    payload: { matchId: string } & Record<string, unknown>,
    viewer: RoomViewer,
) {
    return postMatchAction({ roomId, gameId: THOUSAND_GAME_ID, action }, payload, viewer, thousandMatchViewSchema);
}
