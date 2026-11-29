import { AUTH_VALIDATION } from '@ludora/contracts/auth';
import { z } from 'zod';

const { passwordMinLength, passwordMaxLength } = AUTH_VALIDATION;

/** A password the user is choosing; it must satisfy the account password policy. */
export const newPasswordSchema = z.string().min(passwordMinLength).max(passwordMaxLength);

/** A password the user is submitting to prove an existing credential. */
export const submittedPasswordSchema = z.string().min(1).max(passwordMaxLength);
