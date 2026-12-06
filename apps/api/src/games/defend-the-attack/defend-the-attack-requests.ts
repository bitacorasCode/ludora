import {
    DEFEND_THE_ATTACK_COLORS,
    DEFEND_THE_ATTACK_TERRITORY_IDS,
    type DefendTheAttackColor,
    TERRITORY_CARD_SET_SIZE,
    TERRITORY_DECK_CARD_IDS,
} from '@ludora/contracts/games/defend-the-attack';
import { z } from 'zod';

import { matchMemberSchema, matchTurnSchema } from '../shared/match-requests.js';

const territoryIdSchema = z.enum(DEFEND_THE_ATTACK_TERRITORY_IDS);

const territoryPairSchema = z.strictObject({
    fromTerritoryId: territoryIdSchema,
    toTerritoryId: territoryIdSchema,
});

export const openingColorSchema = matchMemberSchema.extend({
    color: z.enum(Object.keys(DEFEND_THE_ATTACK_COLORS) as DefendTheAttackColor[]),
});

export const openingRollSchema = matchMemberSchema.extend({
    round: z.int().positive(),
});

export const reinforcementPlacementSchema = matchTurnSchema.extend({
    placements: z.array(z.strictObject({
        territoryId: territoryIdSchema,
        armies: z.int().positive(),
    })).min(1).max(DEFEND_THE_ATTACK_TERRITORY_IDS.length),
});

export const cardExchangeSchema = matchTurnSchema.extend({
    cardIds: z.array(z.enum(TERRITORY_DECK_CARD_IDS)).length(TERRITORY_CARD_SET_SIZE),
});

export const attackSchema = matchTurnSchema.extend(territoryPairSchema.shape);

export const endTurnSchema = matchTurnSchema.extend({
    moves: z.array(territoryPairSchema.extend({ armies: z.int().positive() })).default([]),
});

export type OpeningColorDto = z.infer<typeof openingColorSchema>;
export type OpeningRollDto = z.infer<typeof openingRollSchema>;
export type ReinforcementPlacementDto = z.infer<typeof reinforcementPlacementSchema>;
export type CardExchangeDto = z.infer<typeof cardExchangeSchema>;
export type AttackDto = z.infer<typeof attackSchema>;
export type EndTurnDto = z.infer<typeof endTurnSchema>;
