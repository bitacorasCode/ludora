import {
    type AttackResult,
    DEFEND_THE_ATTACK_COLORS,
    DEFEND_THE_ATTACK_CONTINENTS,
    DEFEND_THE_ATTACK_MATCH_PHASE,
    DEFEND_THE_ATTACK_MISSION_KIND,
    DEFEND_THE_ATTACK_TERRITORY_IDS,
    DEFEND_THE_ATTACK_TURN_STEP,
    DEFEND_THE_ATTACK_VICTORY_KIND,
    type DefendTheAttackColor,
    type DefendTheAttackContinentId,
    type DefendTheAttackMatchView,
    type DefendTheAttackMission,
    DIE_SIDES,
    MAX_COMBAT_DICE,
    MIN_DIE_VALUE,
    REINFORCEMENT_SOURCE,
    TERRITORY_CARD_SET_SIZE,
    TERRITORY_DECK_CARD_IDS,
} from '@ludora/contracts/games/defend-the-attack';
import { z } from 'zod';

import { matchRequestSchema, matchTurnRequestSchema } from '@/features/games/schema';

const territoryIdSchema = z.enum(DEFEND_THE_ATTACK_TERRITORY_IDS);
const playerColorSchema = z.enum(Object.keys(DEFEND_THE_ATTACK_COLORS) as DefendTheAttackColor[]);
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
}) satisfies z.ZodType<AttackResult>;

const missionSchema = z.discriminatedUnion('kind', [
    z.object({
        kind: z.literal(DEFEND_THE_ATTACK_MISSION_KIND.continents),
        continents: z.tuple([continentIdSchema, continentIdSchema]),
        needsThirdContinent: z.boolean(),
    }),
    z.object({
        kind: z.literal(DEFEND_THE_ATTACK_MISSION_KIND.elimination),
        targetMemberId: z.uuid(),
        targetColor: playerColorSchema,
        fallbackTerritoryCount: z.int().positive(),
    }),
    z.object({
        kind: z.literal(DEFEND_THE_ATTACK_MISSION_KIND.territories),
        count: z.int().positive(),
        minimumArmies: z.int().positive(),
    }),
]) satisfies z.ZodType<DefendTheAttackMission>;

const victoryBaseSchema = z.object({ memberId: z.uuid(), attackRevision: revisionSchema.nullable() });

export const defendTheAttackMatchViewSchema = z.object({
    phase: z.enum(DEFEND_THE_ATTACK_MATCH_PHASE),
    revision: revisionSchema,
    players: z.array(z.object({
        memberId: z.uuid(),
        name: z.string().nullable(),
        guestNumber: z.int().positive().nullable(),
        color: playerColorSchema.nullable(),
        exchangeCount: z.int().nonnegative(),
    })),
    openingRoll: z.object({
        round: z.int().positive(),
        eligibleMemberIds: z.array(z.uuid()),
        rolls: z.array(z.object({ memberId: z.uuid(), round: z.int().positive(), value: dieValueSchema })),
    }),
    firstPlayerId: z.uuid().nullable(),
    turn: z.object({
        memberId: z.uuid(),
        step: z.enum(DEFEND_THE_ATTACK_TURN_STEP),
        round: z.int().nonnegative(),
        conqueredThisTurn: z.boolean(),
    }).nullable(),
    reinforcements: z.object({
        total: z.int().positive(),
        sources: z.tuple([baseReinforcementSchema]).rest(z.discriminatedUnion('kind', [cardExchangeReinforcementSchema, continentReinforcementSchema])),
    }).nullable(),
    territories: z.array(matchTerritorySchema),
    lastAttack: attackResultSchema.nullable(),
    lastExchange: z.object({
        memberId: z.uuid(),
        revision: revisionSchema,
        territoryBonuses: z.array(territoryArmiesSchema).max(TERRITORY_CARD_SET_SIZE),
    }).nullable(),
    winner: z.discriminatedUnion('kind', [
        victoryBaseSchema.extend({ kind: z.literal(DEFEND_THE_ATTACK_VICTORY_KIND.mission), mission: missionSchema }),
        victoryBaseSchema.extend({ kind: z.literal(DEFEND_THE_ATTACK_VICTORY_KIND.worldDomination) }),
    ]).nullable(),
    cards: z.object({
        stockCount: z.int().nonnegative().max(TERRITORY_DECK_CARD_IDS.length),
        hand: z.array(deckCardIdSchema).max(TERRITORY_DECK_CARD_IDS.length),
    }),
    mission: missionSchema.nullable(),
}) satisfies z.ZodType<DefendTheAttackMatchView>;

export const chooseColorRequestSchema = matchRequestSchema.extend({
    color: playerColorSchema,
});

export const rollOpeningDieRequestSchema = matchRequestSchema.extend({
    round: z.int().positive(),
});

export const placeReinforcementsRequestSchema = matchTurnRequestSchema.extend({
    placements: z.array(territoryArmiesSchema).min(1).max(DEFEND_THE_ATTACK_TERRITORY_IDS.length),
});

export const exchangeCardsRequestSchema = matchTurnRequestSchema.extend({
    cardIds: z.array(deckCardIdSchema).length(TERRITORY_CARD_SET_SIZE),
});

export const attackRequestSchema = matchTurnRequestSchema.extend(territoryPairSchema.shape);

export const endTurnRequestSchema = matchTurnRequestSchema.extend({
    moves: z.array(territoryPairSchema.extend({ armies: z.int().positive() })),
});
