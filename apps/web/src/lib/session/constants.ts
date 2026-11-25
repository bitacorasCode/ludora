import { NODE_ENVIRONMENT } from '@/config/environment';
import { type AccountSection, APP_ROUTES, AUTH_RETURN_TO_PARAM } from '@/config/routes';

export const SESSION_COOKIE_NAME = 'ludora_session';
export const REFRESH_TOKEN_COOKIE_NAME = process.env.NODE_ENV === NODE_ENVIRONMENT.production
    ? '__Host-ludora_refresh'
    : 'ludora_refresh';
export const SESSION_REVISION_COOKIE_NAME = 'ludora_session_revision';

export const SESSION_EXPIRED_NOTICE = { param: 'sessionExpired', value: '1' } as const;

export const SESSION_EXPIRED_LOGIN_LOCATION = {
    pathname: APP_ROUTES.login,
    query: { [SESSION_EXPIRED_NOTICE.param]: SESSION_EXPIRED_NOTICE.value },
};

export { AUTH_RETURN_TO_PARAM as ACCOUNT_RETURN_TO_PARAM };

export function getAccountLoginLocation(
    returnTo: AccountSection['href'],
    sessionExpired = false,
) {
    return {
        pathname: APP_ROUTES.login,
        query: {
            ...(sessionExpired ? SESSION_EXPIRED_LOGIN_LOCATION.query : {}),
            [AUTH_RETURN_TO_PARAM]: returnTo,
        },
    };
}
