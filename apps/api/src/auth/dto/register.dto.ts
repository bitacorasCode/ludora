import {
    AUTH_VALIDATION,
    mixesConfusableScripts,
    NICKNAME_PATTERN,
    normalizeNickname,
} from '@ludora/contracts/auth';
import { isReservedGuestNickname } from '@ludora/contracts/rooms';
import { z } from 'zod';

import { emailSchema } from '../schemas/email.schema.js';
import { newPasswordSchema } from '../schemas/password.schema.js';

export const registerSchema = z.strictObject({
    nickname: z.string()
        .overwrite(normalizeNickname)
        .min(AUTH_VALIDATION.nicknameMinLength)
        .max(AUTH_VALIDATION.nicknameMaxLength)
        .regex(NICKNAME_PATTERN, 'Use only letters, numbers, spaces, periods, hyphens, and underscores.')
        .refine((nickname) => !mixesConfusableScripts(nickname), 'Use letters from a single alphabet.')
        .refine((nickname) => !isReservedGuestNickname(nickname), 'This nickname is reserved for room guests.'),
    email: emailSchema,
    password: newPasswordSchema,
});

export type RegisterDto = z.infer<typeof registerSchema>;
