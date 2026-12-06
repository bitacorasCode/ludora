'use server';

import { DEFEND_THE_ATTACK_MOVE_PATH, type DefendTheAttackColor } from '@ludora/contracts/games/defend-the-attack';

import type { RoomViewer } from '@/features/rooms/schema';

import { openingColorSchema, openingRollSchema } from './schema';
import { sendDefendTheAttackMove } from './server/match-moves';

export async function chooseMatchColor(roomId: string, matchId: string, color: DefendTheAttackColor, viewer: RoomViewer) {
    return sendDefendTheAttackMove(DEFEND_THE_ATTACK_MOVE_PATH.chooseColor, openingColorSchema,
        { roomId, matchId, color }, viewer);
}

export async function rollOpeningDie(roomId: string, matchId: string, round: number, viewer: RoomViewer) {
    return sendDefendTheAttackMove(DEFEND_THE_ATTACK_MOVE_PATH.rollOpeningDie, openingRollSchema,
        { roomId, matchId, round }, viewer);
}
