'use server';

import {
    DEFEND_THE_ATTACK_MOVE_PATH,
    type MatchArmyMove,
    type MatchAttackSelection,
} from '@ludora/contracts/games/defend-the-attack';

import type { RoomViewer } from '@/features/rooms/schema';

import { attackRequestSchema, endTurnRequestSchema, turnRequestSchema } from './schema';
import { sendDefendTheAttackMove } from './server/match-moves';

export async function attackTerritory(
    roomId: string,
    matchId: string,
    expectedRevision: number,
    selection: MatchAttackSelection,
    viewer: RoomViewer,
) {
    return sendDefendTheAttackMove(DEFEND_THE_ATTACK_MOVE_PATH.attack, attackRequestSchema,
        { ...selection, roomId, matchId, expectedRevision }, viewer);
}

export async function startArmyMovement(roomId: string, matchId: string, expectedRevision: number, viewer: RoomViewer) {
    return sendDefendTheAttackMove(DEFEND_THE_ATTACK_MOVE_PATH.startArmyMovement, turnRequestSchema,
        { roomId, matchId, expectedRevision }, viewer);
}

export async function finishCombatTurn(
    roomId: string, matchId: string, expectedRevision: number, moves: readonly MatchArmyMove[], viewer: RoomViewer,
) {
    return sendDefendTheAttackMove(DEFEND_THE_ATTACK_MOVE_PATH.endTurn, endTurnRequestSchema,
        { roomId, matchId, expectedRevision, moves: [...moves] }, viewer);
}
