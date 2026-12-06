'use server';

import {
    type ArmyMove,
    type AttackSelection,
    DEFEND_THE_ATTACK_MOVE_PATH,
} from '@ludora/contracts/games/defend-the-attack';

import type { RoomViewer } from '@/features/rooms/schema';

import { attackRequestSchema, endTurnRequestSchema, turnRequestSchema } from './schema';
import { sendDefendTheAttackMove } from './server/match-moves';

export async function attackTerritory(
    roomId: string,
    matchId: string,
    expectedRevision: number,
    selection: AttackSelection,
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
    roomId: string, matchId: string, expectedRevision: number, moves: readonly ArmyMove[], viewer: RoomViewer,
) {
    return sendDefendTheAttackMove(DEFEND_THE_ATTACK_MOVE_PATH.endTurn, endTurnRequestSchema,
        { roomId, matchId, expectedRevision, moves: [...moves] }, viewer);
}
