import { findGameDefinition, type GameId } from '@ludora/contracts/games';
import { z } from 'zod';

export const gameIdSchema = z.custom<GameId>(
    (value) => typeof value === 'string' && findGameDefinition(value) !== undefined,
);
