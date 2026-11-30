import type { MIL_GAME_ID } from '@ludora/contracts/games';

import type { ActiveRoomMatch } from '@/features/rooms/schema';

export type MilRoom = ActiveRoomMatch<typeof MIL_GAME_ID>;
