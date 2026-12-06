'use server';

import type { TerritoryDeckCardId } from '@ludora/contracts/games/defend-the-attack';
import { DEFEND_THE_ATTACK_MOVE_PATH, type ReinforcementPlacement } from '@ludora/contracts/games/defend-the-attack';

import type { RoomViewer } from '@/features/rooms/schema';

import { cardExchangeSchema, reinforcementPlacementSchema } from './schema';
import { sendDefendTheAttackMove } from './server/match-moves';

export async function confirmReinforcements(
    roomId: string, matchId: string, expectedRevision: number, placements: ReinforcementPlacement[], viewer: RoomViewer,
) {
    return sendDefendTheAttackMove(DEFEND_THE_ATTACK_MOVE_PATH.placeReinforcements, reinforcementPlacementSchema,
        { roomId, matchId, expectedRevision, placements }, viewer);
}

export async function exchangeTerritoryCards(
    roomId: string, matchId: string, expectedRevision: number, cardIds: readonly TerritoryDeckCardId[], viewer: RoomViewer,
) {
    return sendDefendTheAttackMove(DEFEND_THE_ATTACK_MOVE_PATH.exchangeCards, cardExchangeSchema,
        { roomId, matchId, expectedRevision, cardIds: [...cardIds] }, viewer);
}
