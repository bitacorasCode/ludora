import type { THOUSAND_GAME_ID } from '@ludora/contracts/games';
import type { ThousandCard } from '@ludora/contracts/games/thousand';

import type { ActiveRoomMatch } from '@/features/rooms/schema';

export type ThousandRoom = ActiveRoomMatch<typeof THOUSAND_GAME_ID>;

/** Display data for one seat at the table. */
export type ThousandSeatPlayer = {
  memberId: string;
  name: string;
  handCount: number;
  isDealer: boolean;
  isTurn: boolean;
  firstPlayerCard: ThousandCard | null;
  /** Lost an earlier tie-break round, or did not win the draw, while first-player cards are shown. */
  isOutOfFirstPlayerDraw: boolean;
};
