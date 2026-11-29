import { normalizeEmail } from '@ludora/contracts/auth';
import { z } from 'zod';

import { createNicknameSchema } from '@/lib/schemas';

type NicknameTranslator = Parameters<typeof createNicknameSchema>[0];

export function createSocialRegistrationSchema(
    t: NicknameTranslator & ((key: 'emailInvalid') => string),
    requiresEmail: boolean,
) {
    const emailSchema = z.string().overwrite(normalizeEmail).pipe(z.email(t('emailInvalid')));

    return z.object({
        nickname: createNicknameSchema(t),
        email: requiresEmail
            ? emailSchema
            : z.union([z.literal(''), emailSchema]).optional(),
    });
}

export type SocialRegistrationFormData = z.infer<
    ReturnType<typeof createSocialRegistrationSchema>
>;
