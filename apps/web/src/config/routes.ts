export const APP_ROUTES = {
    home: '/',
    games: '/games',
    ranking: '/ranking',
    login: '/login',
    register: '/register',
    completeGoogleAuth: '/complete-google-auth',
    completeRegistration: '/complete-registration',
    verifyEmail: '/verify-email',
    forgotPassword: '/forgot-password',
    resetPassword: '/reset-password',
    preferences: '/preferences',
    account: '/account',
    accountProfile: '/account/profile',
    accountActivity: '/account/activity',
    accountSettings: '/account/settings',
    accountPreferences: '/account/preferences',
} as const;

export const ACCOUNT_SECTIONS = [
    { href: APP_ROUTES.accountProfile, label: 'profile' },
    { href: APP_ROUTES.accountSettings, label: 'settings' },
    { href: APP_ROUTES.accountActivity, label: 'activity' },
    { href: APP_ROUTES.accountPreferences, label: 'preferences' },
] as const;

export type AccountSection = (typeof ACCOUNT_SECTIONS)[number];

export function findAccountSection(href: unknown) {
    return ACCOUNT_SECTIONS.find((section) => section.href === href);
}
