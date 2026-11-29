import {
    AUTH_VALIDATION,
    mixesConfusableScripts,
    NICKNAME_PATTERN,
    normalizeEmail,
    normalizeNickname,
} from '@ludora/contracts/auth';
import { isReservedGuestNickname } from '@ludora/contracts/rooms';
import { z } from 'zod';

import esMessages from '@/messages/es.json';

type ValidationKey = keyof typeof esMessages.Register.validation;
type ValidationValues = { minLength?: number; maxLength?: number };
type NicknameValidationKey = Extract<ValidationKey, `nickname${string}`>;

export function createNicknameSchema(
    t: (key: NicknameValidationKey, values?: ValidationValues) => string,
) {
    const { nicknameMinLength, nicknameMaxLength } = AUTH_VALIDATION;

    return z.string()
        .overwrite(normalizeNickname)
        .min(nicknameMinLength, t('nicknameMin', { minLength: nicknameMinLength }))
        .max(nicknameMaxLength, t('nicknameMax', { maxLength: nicknameMaxLength }))
        .regex(NICKNAME_PATTERN, t('nicknameInvalid'))
        .refine((nickname) => !mixesConfusableScripts(nickname), t('nicknameMixedScripts'))
        .refine((nickname) => !isReservedGuestNickname(nickname), t('nicknameReserved'));
}

export function createRegisterSchema(
    t: (key: ValidationKey, values?: ValidationValues) => string,
) {
    const { passwordMinLength, passwordMaxLength } = AUTH_VALIDATION;
    const invalidEmail = t('emailInvalid');

    return z.object({
        nickname: createNicknameSchema(t),
        email: z.string(invalidEmail).overwrite(normalizeEmail).pipe(z.email(invalidEmail)),
        password: z.string()
            .min(passwordMinLength, t('passwordMin', { minLength: passwordMinLength }))
            .max(passwordMaxLength, t('passwordMax', { maxLength: passwordMaxLength })),
        confirmPassword: z.string().min(1, t('confirmPasswordRequired')),
    }).refine(
        ({ password, confirmPassword }) =>
            confirmPassword.length === 0 || password === confirmPassword,
        {
            path: ['confirmPassword'],
            message: t('passwordMismatch'),
        },
    );
}

export type RegisterFormData = z.infer<
    ReturnType<typeof createRegisterSchema>
>;
