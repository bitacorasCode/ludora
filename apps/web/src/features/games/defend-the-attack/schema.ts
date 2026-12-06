import { TERRITORY_CARD_SET_SIZE, TERRITORY_DECK_CARD_IDS } from '@ludora/contracts/cards/territory';
import {
    DEFEND_THE_ATTACK_CONTINENTS,
    DEFEND_THE_ATTACK_TERRITORY_IDS,
    type DefendTheAttackContinentId,
    type DefendTheAttackMatchView,
    DIE_SIDES,
    MATCH_MISSION_KIND,
    MATCH_PLAYER_COLORS,
    MATCH_TURN_PHASE,
    type MatchAttackResult,
    type MatchMission,
    type MatchOpening,
    type MatchPlayerColor,
    MAX_COMBAT_DICE,
    MIN_DIE_VALUE,
    REINFORCEMENT_SOURCE,
} from '@ludora/contracts/games/defend-the-attack';
import { z } from 'zod';

const territoryIdSchema = z.enum(DEFEND_THE_ATTACK_TERRITORY_IDS);
const playerColorSchema = z.enum(Object.keys(MATCH_PLAYER_COLORS) as MatchPlayerColor[]);
const continentIdSchema = z.enum(Object.keys(DEFEND_THE_ATTACK_CONTINENTS) as DefendTheAttackContinentId[]);
const baseReinforcementSchema = z.object({ kind: z.literal(REINFORCEMENT_SOURCE.territories), armies: z.int().positive() });
const cardExchangeReinforcementSchema = baseReinforcementSchema.extend({ kind: z.literal(REINFORCEMENT_SOURCE.cardExchange) });
const continentReinforcementSchema = baseReinforcementSchema.extend({
    kind: z.literal(REINFORCEMENT_SOURCE.continent),
    continentId: continentIdSchema,
});
const dieValueSchema = z.int().min(MIN_DIE_VALUE).max(DIE_SIDES);
const revisionSchema = z.int().nonnegative();
const territoryArmiesSchema = z.object({ territoryId: territoryIdSchema, armies: z.int().positive() });
const deckCardIdSchema = z.enum(TERRITORY_DECK_CARD_IDS);
const matchTerritorySchema = z.object({ territoryId: territoryIdSchema, memberId: z.uuid(), armies: z.int().positive() });
const territoryPairSchema = z.object({
    fromTerritoryId: territoryIdSchema,
    toTerritoryId: territoryIdSchema,
});
const attackSideSchema = z.object({
    memberId: z.uuid(),
    dice: z.array(dieValueSchema).min(MIN_DIE_VALUE).max(MAX_COMBAT_DICE),
    losses: z.int().nonnegative().max(MAX_COMBAT_DICE),
});
const attackResultSchema = territoryPairSchema.extend({
    previousTerritories: z.tuple([matchTerritorySchema, matchTerritorySchema]),
    attacker: attackSideSchema,
    defender: attackSideSchema,
    conquered: z.boolean(),
    revision: revisionSchema,
}) satisfies z.ZodType<MatchAttackResult>;

export const matchMissionSchema = z.discriminatedUnion('kind', [
    z.object({
        kind: z.literal(MATCH_MISSION_KIND.continents),
        continents: z.tuple([continentIdSchema, continentIdSchema]),
        needsThirdContinent: z.boolean(),
    }),
    z.object({
        kind: z.literal(MATCH_MISSION_KIND.elimination),
        targetMemberId: z.uuid(),
        targetColor: playerColorSchema,
        fallbackTerritoryCount: z.int().positive(),
    }),
    z.object({
        kind: z.literal(MATCH_MISSION_KIND.territories),
        count: z.int().positive(),
        minimumArmies: z.int().positive(),
    }),
]) satisfies z.ZodType<MatchMission>;

export const matchOpeningSchema = z.object({
    players: z.array(z.object({
        memberId: z.uuid(),
        name: z.string().nullable(),
        guestNumber: z.int().positive().nullable(),
        color: playerColorSchema.nullable(),
        exchangeCount: z.int().nonnegative(),
    })),
    eligibleMemberIds: z.array(z.uuid()),
    rolls: z.array(z.object({ memberId: z.uuid(), round: z.int().positive(), value: dieValueSchema })),
    round: z.int().positive(),
    revision: revisionSchema,
    firstPlayerId: z.uuid().nullable(),
    initialPlacementMemberId: z.uuid().nullable(),
    reinforcements: z.object({
        total: z.int().positive(),
        sources: z.tuple([baseReinforcementSchema]).rest(z.discriminatedUnion('kind', [cardExchangeReinforcementSchema, continentReinforcementSchema])),
    }).nullable(),
    lastExchange: z.object({
        memberId: z.uuid(),
        revision: revisionSchema,
        territoryBonuses: z.array(territoryArmiesSchema).max(TERRITORY_CARD_SET_SIZE),
    }).nullable(),
    territories: z.array(matchTerritorySchema),
    combat: z.object({
        turnMemberId: z.uuid().nullable(),
        lastAttack: attackResultSchema.nullable(),
        phase: z.enum(MATCH_TURN_PHASE),
        round: z.int().positive(),
        conqueredThisTurn: z.boolean(),
    }).nullable(),
    winner: z.object({
        memberId: z.uuid(),
        mission: matchMissionSchema,
        attackRevision: revisionSchema.nullable(),
    }).nullable(),
}) satisfies z.ZodType<MatchOpening>;

export const defendTheAttackMatchViewSchema = matchOpeningSchema.extend({
    cards: z.object({
        stockCount: z.int().nonnegative().max(TERRITORY_DECK_CARD_IDS.length),
        hand: z.array(deckCardIdSchema).max(TERRITORY_DECK_CARD_IDS.length),
    }),
}) satisfies z.ZodType<DefendTheAttackMatchView>;

const matchRequestSchema = z.object({
    roomId: z.uuid(),
    matchId: z.uuid(),
});

export const turnRequestSchema = matchRequestSchema.extend({
    expectedRevision: revisionSchema,
});

export const attackRequestSchema = turnRequestSchema.extend(territoryPairSchema.shape);

export const endTurnRequestSchema = turnRequestSchema.extend({
    moves: z.array(territoryPairSchema.extend({ armies: z.int().positive() })),
});

export const openingColorSchema = matchRequestSchema.extend({
    color: playerColorSchema,
});

export const openingRollSchema = matchRequestSchema.extend({
    round: z.int().positive(),
});

export const reinforcementPlacementSchema = turnRequestSchema.extend({
    placements: z.array(territoryArmiesSchema)
        .min(1).max(DEFEND_THE_ATTACK_TERRITORY_IDS.length),
});

export const cardExchangeSchema = turnRequestSchema.extend({
    cardIds: z.array(deckCardIdSchema).length(TERRITORY_CARD_SET_SIZE),
});
