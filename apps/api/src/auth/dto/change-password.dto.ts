import { z } from 'zod';

import { newPasswordSchema, submittedPasswordSchema } from '../schemas/password.schema.js';

export const changePasswordSchema = z.strictObject({
    currentPassword: submittedPasswordSchema,
    password: newPasswordSchema,
    expectedUserId: z.uuid(),
});

export type ChangePasswordDto = z.infer<typeof changePasswordSchema>;
