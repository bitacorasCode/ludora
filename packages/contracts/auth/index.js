export const DIGITS_PATTERN = /^[0-9]+$/;

export const AUTH_NEXT_STEP = Object.freeze({
    authenticated: 'authenticated',
    verifyEmail: 'verifyEmail',
    completeRegistration: 'completeRegistration',
});

export const PASSWORD_FORM_MODE = Object.freeze({
    create: 'create',
    reset: 'reset',
});

export const AUTH_ERROR_CODES = Object.freeze({
    invalidCredentials: 'AUTH_INVALID_CREDENTIALS',
    authenticationRequired: 'AUTHENTICATION_REQUIRED',
    invalidToken: 'AUTH_INVALID_TOKEN',
    invalidTokenPayload: 'AUTH_INVALID_TOKEN_PAYLOAD',
    refreshTokenAlreadyRotated: 'AUTH_REFRESH_TOKEN_ALREADY_ROTATED',
    emailAlreadyExists: 'AUTH_EMAIL_ALREADY_EXISTS',
    emailNotVerified: 'AUTH_EMAIL_NOT_VERIFIED',
    emailVerificationInvalid: 'AUTH_EMAIL_VERIFICATION_INVALID',
    emailVerificationExpired: 'AUTH_EMAIL_VERIFICATION_EXPIRED',
    emailVerificationCodeInvalid: 'AUTH_EMAIL_VERIFICATION_CODE_INVALID',
    emailVerificationAttemptsExceeded: 'AUTH_EMAIL_VERIFICATION_ATTEMPTS_EXCEEDED',
    emailVerificationResendTooSoon: 'AUTH_EMAIL_VERIFICATION_RESEND_TOO_SOON',
    nicknameAlreadyExists: 'AUTH_NICKNAME_ALREADY_EXISTS',
    passwordResetInvalid: 'AUTH_PASSWORD_RESET_INVALID',
    currentPasswordInvalid: 'AUTH_CURRENT_PASSWORD_INVALID',
    passwordUnchanged: 'AUTH_PASSWORD_UNCHANGED',
    oauthFlowInvalid: 'AUTH_OAUTH_FLOW_INVALID',
    oauthAuthenticationFailed: 'AUTH_OAUTH_AUTHENTICATION_FAILED',
    oauthUnavailable: 'AUTH_OAUTH_UNAVAILABLE',
    oauthAccountLinkRequired: 'AUTH_OAUTH_ACCOUNT_LINK_REQUIRED',
    oauthRegistrationInvalid: 'AUTH_OAUTH_REGISTRATION_INVALID',
    oauthEmailRequired: 'AUTH_OAUTH_EMAIL_REQUIRED',
    oauthEmailMismatch: 'AUTH_OAUTH_EMAIL_MISMATCH',
    oauthIdentityAlreadyLinked: 'AUTH_OAUTH_IDENTITY_ALREADY_LINKED',
    oauthCancelled: 'AUTH_OAUTH_CANCELLED',
});

export const AUTH_VALIDATION = Object.freeze({
    nicknameMinLength: 2,
    nicknameMaxLength: 24,
    passwordMinLength: 8,
    passwordMaxLength: 128,
});

// Letters, digits, spaces, periods, hyphens and underscores. Excludes control,
// zero-width and symbol characters that could break layouts or hide impersonation.
export const NICKNAME_PATTERN = /^[\p{L}\p{N} _.-]+$/u;

export const EMAIL_VERIFICATION_CODE_LENGTH = 6;

const WHITESPACE_RUN_PATTERN = /\s+/g;

// Scripts whose letters look alike, such as Latin "a" and Cyrillic "а" (Unicode UTS #39).
const CONFUSABLE_SCRIPT_PATTERNS = [
    /\p{Script=Latin}/u,
    /\p{Script=Greek}/u,
    /\p{Script=Cyrillic}/u,
];

/**
 * Detects nicknames that combine Latin, Greek or Cyrillic letters, the usual way
 * to imitate another player with lookalike characters.
 */
export function mixesConfusableScripts(nickname) {
    return CONFUSABLE_SCRIPT_PATTERNS.filter((pattern) => pattern.test(nickname)).length > 1;
}

export function normalizeNickname(nickname) {
    return nickname.normalize('NFKC').trim().replace(WHITESPACE_RUN_PATTERN, ' ');
}

export function normalizeEmail(email) {
    return email.trim().toLowerCase();
}
