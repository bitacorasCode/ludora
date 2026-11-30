import type { THOUSAND_GAME_ID } from '@ludora/contracts/games';

import type { ActiveRoomMatch } from '@/features/rooms/schema';

export type ThousandRoom = ActiveRoomMatch<typeof THOUSAND_GAME_ID>;
