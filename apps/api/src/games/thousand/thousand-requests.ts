import {
    THOUSAND_DRAW_SOURCE,
    THOUSAND_INITIAL_MELD_GROUP_COUNT,
    THOUSAND_MIN_GROUP_SIZE,
} from '@ludora/contracts/games/thousand';
import { z } from 'zod';

import { getEnglishDecksSize } from '../shared/cards/english-deck.js';
import { matchMemberSchema, matchTurnSchema } from '../shared/match-requests.js';
import { THOUSAND_DECKS } from './rules/deck.js';

// Card IDs look like `1-hearts-10` or `0-joker-1`.
const MAX_CARD_ID_LENGTH = 16;
// No request can name more cards than the decks hold.
const TOTAL_CARD_COUNT = getEnglishDecksSize(THOUSAND_DECKS);

const cardIdSchema = z.string().min(1).max(MAX_CARD_ID_LENGTH);
const cardIdsSchema = z.array(cardIdSchema).min(1).max(TOTAL_CARD_COUNT);

export const firstPlayerDrawSchema = matchMemberSchema.extend({
    round: z.int().positive(),
});

export const drawCardsSchema = matchTurnSchema.extend({
    source: z.enum(THOUSAND_DRAW_SOURCE),
});

export const discardCardSchema = matchTurnSchema.extend({
    cardId: cardIdSchema,
});

export const initialMeldSchema = matchTurnSchema.extend({
    groups: z.array(z.array(cardIdSchema).length(THOUSAND_MIN_GROUP_SIZE)).length(THOUSAND_INITIAL_MELD_GROUP_COUNT),
});

export const layDownGroupSchema = matchTurnSchema.extend({
    cardIds: cardIdsSchema.min(THOUSAND_MIN_GROUP_SIZE),
});

export const addToMeldSchema = matchTurnSchema.extend({
    meldId: z.string().min(1).max(MAX_CARD_ID_LENGTH),
    cardIds: cardIdsSchema,
});

export type FirstPlayerDrawDto = z.infer<typeof firstPlayerDrawSchema>;
export type DrawCardsDto = z.infer<typeof drawCardsSchema>;
export type DiscardCardDto = z.infer<typeof discardCardSchema>;
export type InitialMeldDto = z.infer<typeof initialMeldSchema>;
export type LayDownGroupDto = z.infer<typeof layDownGroupSchema>;
export type AddToMeldDto = z.infer<typeof addToMeldSchema>;
