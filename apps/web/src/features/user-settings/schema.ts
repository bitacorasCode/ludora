import { AUTH_VALIDATION } from '@ludora/contracts/auth';
import { z } from 'zod';

import enMessages from '@/messages/en.json';

type PasswordValidationKey = keyof typeof enMessages.UserSettings.password.validation;

export function createChangePasswordSchema(
  t: (key: PasswordValidationKey, values?: { maxLength: number }) => string,
) {
  const { passwordMinLength, passwordMaxLength } = AUTH_VALIDATION;

  return z.object({
    currentPassword: z.string().min(1, t('currentPasswordRequired')),
    newPassword: z.string()
      .min(passwordMinLength, t('passwordMin'))
      .max(passwordMaxLength, t('passwordMax', { maxLength: passwordMaxLength })),
    confirmPassword: z.string().min(1, t('confirmPasswordRequired')),
  }).refine(
    ({ newPassword, confirmPassword }) =>
      confirmPassword.length === 0 || newPassword === confirmPassword,
    { path: ['confirmPassword'], message: t('passwordMismatch') },
  ).refine(
    ({ currentPassword, newPassword }) =>
      currentPassword.length === 0 || currentPassword !== newPassword,
    { path: ['newPassword'], message: t('passwordUnchanged') },
  );
}

export type ChangePasswordFormData = z.infer<ReturnType<typeof createChangePasswordSchema>>;
