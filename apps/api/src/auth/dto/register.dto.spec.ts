import { AUTH_VALIDATION } from '@ludora/contracts/auth';

import { registerSchema } from './register.dto.js';

describe('registerSchema', () => {
    const data = {
        nickname: 'Jugadora_9',
        email: 'player@example.com',
        password: 'StrongPassword123!',
    };
    const { nicknameMaxLength, passwordMaxLength } = AUTH_VALIDATION;

    it('accepts a valid registration', () => {
        expect(registerSchema.parse(data)).toEqual(data);
    });

    it.each([
        ['accents and the allowed punctuation', 'José María-1.2'],
        ['a single non-Latin script', 'Иван'],
        ['the maximum length', 'a'.repeat(nicknameMaxLength)],
    ])('accepts a nickname with %s', (_case, nickname) => {
        expect(registerSchema.safeParse({ ...data, nickname }).success).toBe(true);
    });

    it('normalizes width variants, outer spaces and inner whitespace before validating', () => {
        expect(registerSchema.parse({ ...data, nickname: '  Ｆｕｌｌ\n\twidth  ' }).nickname).toBe('Full width');
    });

    it.each([
        ['is too long', 'a'.repeat(nicknameMaxLength + 1)],
        ['has a zero-width character', 'Ignacio​'],
        ['has an emoji', 'Player😀'],
        ['has markup', '<script>'],
        ['mixes Latin and Cyrillic lookalikes', 'Ignаcio'],
        ['mixes Latin and Greek', 'Player Ω'],
        ['uses the reserved guest alias format', 'Invitado #3'],
    ])('rejects a nickname that %s', (_case, nickname) => {
        expect(registerSchema.safeParse({ ...data, nickname }).success).toBe(false);
    });

    it('accepts the maximum password length and rejects one character more', () => {
        expect(registerSchema.safeParse({ ...data, password: 'p'.repeat(passwordMaxLength) }).success).toBe(true);
        expect(registerSchema.safeParse({ ...data, password: 'p'.repeat(passwordMaxLength + 1) }).success).toBe(false);
    });
});
