import { AUTH_VALIDATION } from '@ludora/contracts/auth';

import { loginSchema } from '../dto/login.dto.js';
import { resetPasswordSchema } from '../dto/reset-password.dto.js';
import { newPasswordSchema, submittedPasswordSchema } from './password.schema.js';

describe('password schemas', () => {
    const { passwordMinLength, passwordMaxLength } = AUTH_VALIDATION;

    it('bounds a new password by the account policy', () => {
        expect(newPasswordSchema.safeParse('p'.repeat(passwordMinLength - 1)).success).toBe(false);
        expect(newPasswordSchema.safeParse('p'.repeat(passwordMinLength)).success).toBe(true);
        expect(newPasswordSchema.safeParse('p'.repeat(passwordMaxLength)).success).toBe(true);
        expect(newPasswordSchema.safeParse('p'.repeat(passwordMaxLength + 1)).success).toBe(false);
    });

    it('accepts any non-empty submitted password up to the maximum length', () => {
        expect(submittedPasswordSchema.safeParse('').success).toBe(false);
        expect(submittedPasswordSchema.safeParse('x').success).toBe(true);
        expect(submittedPasswordSchema.safeParse('p'.repeat(passwordMaxLength + 1)).success).toBe(false);
    });

    it('rejects oversized passwords at login and password reset before hashing', () => {
        const oversized = 'p'.repeat(passwordMaxLength + 1);

        expect(loginSchema.safeParse({ email: 'player@example.com', password: oversized }).success).toBe(false);
        expect(resetPasswordSchema.safeParse({ token: 'dG9rZW4', password: oversized }).success).toBe(false);
    });
});
