import { AUTH_VALIDATION } from '@ludora/contracts/auth';
import { z } from 'zod';

const { passwordMinLength, passwordMaxLength } = AUTH_VALIDATION;

export const newPasswordSchema = z.string().min(passwordMinLength).max(passwordMaxLength);

export const submittedPasswordSchema = z.string().min(1).max(passwordMaxLength);
