import { DIGITS_PATTERN } from '@ludora/contracts/auth';
import { HEX_64_PATTERN } from '@ludora/security';
import { z } from 'zod';

const NODE_ENVIRONMENTS = ['development', 'test', 'production'] as const;
const POSTGRES_PROTOCOL_PATTERN = /^postgres(?:ql)?$/;

/**
 * Validates, at startup, the variables that no provider checks on its own.
 * Mail, Google OAuth, password recovery and internal request settings are
 * validated by their owning providers while the application boots.
 */
const environmentSchema = z.looseObject({
    NODE_ENV: z.enum(NODE_ENVIRONMENTS).optional(),
    ROOM_IDLE_EXPIRATION_ENABLED: z.enum(['true', 'false']).optional(),
    PORT: z.string().regex(DIGITS_PATTERN, 'PORT must be a number.').optional(),
    DATABASE_URL: z.url({
        protocol: POSTGRES_PROTOCOL_PATTERN,
        error: 'DATABASE_URL must be a PostgreSQL connection URL.',
    }),
    JWT_SECRET: z.string({ error: 'JWT_SECRET is required.' })
        .regex(HEX_64_PATTERN, 'JWT_SECRET must contain 64 hexadecimal characters.'),
    WEB_ORIGIN: z.url({ error: 'WEB_ORIGIN must be the web app origin, such as https://ludora.example.' }).optional(),
}).refine(
    ({ NODE_ENV, WEB_ORIGIN }) => NODE_ENV !== 'production' || WEB_ORIGIN !== undefined,
    { path: ['WEB_ORIGIN'], error: 'WEB_ORIGIN is required in production.' },
);

export function validateEnvironment(environment: Record<string, unknown>) {
    const result = environmentSchema.safeParse(environment);

    if (!result.success) {
        throw new Error(`Invalid environment configuration:\n${z.prettifyError(result.error)}`);
    }

    return result.data;
}
