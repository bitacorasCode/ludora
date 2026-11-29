import { z } from 'zod';

import { emailSchema } from '../schemas/email.schema.js';
import { submittedPasswordSchema } from '../schemas/password.schema.js';

export const loginSchema = z.strictObject({
    email: emailSchema,
    password: submittedPasswordSchema,
});

export type LoginDto = z.infer<typeof loginSchema>;
