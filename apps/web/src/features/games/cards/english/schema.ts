import {
    ENGLISH_JOKER_RANK,
    ENGLISH_RANKS,
    ENGLISH_SUITS,
    type EnglishCard,
} from '@ludora/contracts/cards/english';
import { z } from 'zod';

const cardIdSchema = z.string().min(1);

export const englishCardSchema = z.union([
    z.object({ id: cardIdSchema, rank: z.enum(ENGLISH_RANKS), suit: z.enum(ENGLISH_SUITS) }),
    z.object({ id: cardIdSchema, rank: z.literal(ENGLISH_JOKER_RANK), suit: z.null() }),
]) satisfies z.ZodType<EnglishCard>;
