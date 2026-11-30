import type { DEFEND_THE_ATTACK_GAME_ID } from '@ludora/contracts/games';

import type { ActiveRoomMatch } from '@/features/rooms/schema';

export type DefendTheAttackRoom = ActiveRoomMatch<typeof DEFEND_THE_ATTACK_GAME_ID>;
