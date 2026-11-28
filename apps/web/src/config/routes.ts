export const APP_ROUTES = {
    home: '/',
    games: '/games',
    rooms: '/rooms',
    roomInvite: '/rooms/invite',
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

export const AUTH_RETURN_TO_PARAM = 'returnTo';

export function findAccountSection(href: unknown) {
    return ACCOUNT_SECTIONS.find((section) => section.href === href);
}

export function getRoomInvitationPath(inviteCode: string) {
    return `${APP_ROUTES.roomInvite}/${inviteCode}` as const;
}

export function getRoomMatchPath(roomId: string, matchId: string) {
    return `${APP_ROUTES.rooms}/${roomId}/match/${matchId}` as const;
}
