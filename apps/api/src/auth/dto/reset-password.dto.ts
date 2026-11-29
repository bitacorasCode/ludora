import { z } from 'zod';

import { newPasswordSchema } from '../schemas/password.schema.js';

export const resetPasswordSchema = z.strictObject({
    token: z.base64url().min(1),
    password: newPasswordSchema,
});

export type ResetPasswordDto = z.infer<typeof resetPasswordSchema>;
