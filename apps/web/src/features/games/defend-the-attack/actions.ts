'use server';

import { DEFEND_THE_ATTACK_MOVE_PATH } from '@ludora/contracts/games/defend-the-attack';
import type { z } from 'zod';

import { matchTurnRequestSchema } from '@/features/games/schema';
import type { RoomViewer } from '@/features/rooms/schema';

import {
    attackRequestSchema,
    chooseColorRequestSchema,
    endTurnRequestSchema,
    exchangeCardsRequestSchema,
    placeReinforcementsRequestSchema,
    rollOpeningDieRequestSchema,
} from './schema';
import { sendDefendTheAttackMove } from './server/match-moves';

export async function chooseMatchColor(request: z.input<typeof chooseColorRequestSchema>, viewer: RoomViewer) {
    return sendDefendTheAttackMove(DEFEND_THE_ATTACK_MOVE_PATH.chooseColor, chooseColorRequestSchema, request, viewer);
}

export async function rollForFirstPlayer(request: z.input<typeof rollOpeningDieRequestSchema>, viewer: RoomViewer) {
    return sendDefendTheAttackMove(DEFEND_THE_ATTACK_MOVE_PATH.rollOpeningDie, rollOpeningDieRequestSchema, request, viewer);
}

export async function confirmReinforcements(request: z.input<typeof placeReinforcementsRequestSchema>, viewer: RoomViewer) {
    return sendDefendTheAttackMove(DEFEND_THE_ATTACK_MOVE_PATH.placeReinforcements, placeReinforcementsRequestSchema, request, viewer);
}

export async function exchangeTerritoryCards(request: z.input<typeof exchangeCardsRequestSchema>, viewer: RoomViewer) {
    return sendDefendTheAttackMove(DEFEND_THE_ATTACK_MOVE_PATH.exchangeCards, exchangeCardsRequestSchema, request, viewer);
}

export async function attackTerritory(request: z.input<typeof attackRequestSchema>, viewer: RoomViewer) {
    return sendDefendTheAttackMove(DEFEND_THE_ATTACK_MOVE_PATH.attack, attackRequestSchema, request, viewer);
}

export async function startArmyMovement(request: z.input<typeof matchTurnRequestSchema>, viewer: RoomViewer) {
    return sendDefendTheAttackMove(DEFEND_THE_ATTACK_MOVE_PATH.startArmyMovement, matchTurnRequestSchema, request, viewer);
}

export async function finishTurn(request: z.input<typeof endTurnRequestSchema>, viewer: RoomViewer) {
    return sendDefendTheAttackMove(DEFEND_THE_ATTACK_MOVE_PATH.endTurn, endTurnRequestSchema, request, viewer);
}
