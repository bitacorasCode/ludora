import { TERRITORY_CARD_SET_SIZE, TERRITORY_DECK_CARD_IDS } from '@ludora/contracts/cards/territory';
import { DEFEND_THE_ATTACK_TERRITORY_IDS, MATCH_PLAYER_COLORS, type MatchPlayerColor } from '@ludora/contracts/games/defend-the-attack';
import { z } from 'zod';

import { guestRoomAccessSchema, roomMemberSchema } from '../../rooms/room-requests.js';

const territoryIdSchema = z.enum(DEFEND_THE_ATTACK_TERRITORY_IDS);

const matchMemberSchema = roomMemberSchema.extend({
    matchId: z.uuid().toLowerCase(),
});

export const openingColorSchema = matchMemberSchema.extend({
    color: z.enum(Object.keys(MATCH_PLAYER_COLORS) as MatchPlayerColor[]),
});

export const guestOpeningColorSchema = openingColorSchema.extend(guestRoomAccessSchema.shape);

export const openingRollSchema = matchMemberSchema.extend({
    round: z.int().positive(),
});

export const guestOpeningRollSchema = openingRollSchema.extend(guestRoomAccessSchema.shape);

export const turnRequestSchema = matchMemberSchema.extend({
    expectedRevision: z.int().nonnegative(),
});

export const reinforcementPlacementSchema = turnRequestSchema.extend({
    placements: z.array(z.strictObject({
        territoryId: territoryIdSchema,
        armies: z.int().positive(),
    })).min(1).max(DEFEND_THE_ATTACK_TERRITORY_IDS.length),
});

export const guestReinforcementPlacementSchema = reinforcementPlacementSchema.extend(guestRoomAccessSchema.shape);

export const cardExchangeSchema = turnRequestSchema.extend({
    cardIds: z.array(z.enum(TERRITORY_DECK_CARD_IDS)).length(TERRITORY_CARD_SET_SIZE),
});

export const guestCardExchangeSchema = cardExchangeSchema.extend(guestRoomAccessSchema.shape);

const territoryPairSchema = z.strictObject({
    fromTerritoryId: territoryIdSchema,
    toTerritoryId: territoryIdSchema,
});

export const attackSchema = turnRequestSchema.extend(territoryPairSchema.shape);

export const endTurnSchema = turnRequestSchema.extend({
    moves: z.array(territoryPairSchema.extend({ armies: z.int().positive() })).default([]),
});

export const guestTurnRequestSchema = turnRequestSchema.extend(guestRoomAccessSchema.shape);
export const guestEndTurnSchema = endTurnSchema.extend(guestRoomAccessSchema.shape);
export const guestAttackSchema = attackSchema.extend(guestRoomAccessSchema.shape);

export type MatchMemberDto = z.infer<typeof matchMemberSchema>;
export type OpeningColorDto = z.infer<typeof openingColorSchema>;
export type GuestOpeningColorDto = z.infer<typeof guestOpeningColorSchema>;
export type OpeningRollDto = z.infer<typeof openingRollSchema>;
export type GuestOpeningRollDto = z.infer<typeof guestOpeningRollSchema>;
export type ReinforcementPlacementDto = z.infer<typeof reinforcementPlacementSchema>;
export type GuestReinforcementPlacementDto = z.infer<typeof guestReinforcementPlacementSchema>;
export type CardExchangeDto = z.infer<typeof cardExchangeSchema>;
export type GuestCardExchangeDto = z.infer<typeof guestCardExchangeSchema>;
export type EndTurnDto = z.infer<typeof endTurnSchema>;
export type TurnRequestDto = z.infer<typeof turnRequestSchema>;
export type GuestTurnRequestDto = z.infer<typeof guestTurnRequestSchema>;
export type AttackDto = z.infer<typeof attackSchema>;
export type GuestEndTurnDto = z.infer<typeof guestEndTurnSchema>;
export type GuestAttackDto = z.infer<typeof guestAttackSchema>;
