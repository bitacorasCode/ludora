import { AUTH_ERROR_CODES, AUTH_VALIDATION } from '@ludora/contracts/auth';
import type { DefaultValues } from 'react-hook-form';

import type { RegisterFormData } from '@/lib/schemas';

export const REGISTER_FORM_ID = 'register-form';

type RegisterField = {
    name: keyof RegisterFormData;
    inputType: 'text' | 'email' | 'password';
    autoComplete: string;
    defaultValue: string;
};

export const userFields = [
    {
        name: 'nickname',
        inputType: 'text',
        autoComplete: 'username',
        defaultValue: '',
    },
    {
        name: 'email',
        inputType: 'email',
        autoComplete: 'email',
        defaultValue: '',
    },
    {
        name: 'password',
        inputType: 'password',
        autoComplete: 'new-password',
        defaultValue: '',
    },
    {
        name: 'confirmPassword',
        inputType: 'password',
        autoComplete: 'new-password',
        defaultValue: '',
    },
] as const satisfies readonly RegisterField[];

// Browser-side input limits that mirror the schema; email relies on schema validation only.
export const REGISTER_FIELD_MAX_LENGTH: Partial<Record<keyof RegisterFormData, number>> = {
    nickname: AUTH_VALIDATION.nicknameMaxLength,
    password: AUTH_VALIDATION.passwordMaxLength,
    confirmPassword: AUTH_VALIDATION.passwordMaxLength,
};

export const userDefaultValues = Object.fromEntries(
    userFields.map(({ name, defaultValue }) => [name, defaultValue]),
) as DefaultValues<RegisterFormData>;

export const REGISTER_FIELD_ERRORS = new Map<string, keyof RegisterFormData>([
    [AUTH_ERROR_CODES.emailAlreadyExists, 'email'],
    [AUTH_ERROR_CODES.nicknameAlreadyExists, 'nickname'],
]);
