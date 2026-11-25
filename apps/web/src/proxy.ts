import { type NextRequest, NextResponse } from 'next/server';
import { hasLocale } from 'next-intl';
import createMiddleware from 'next-intl/middleware';

import { APP_ROUTES, findAccountSection } from './config/routes';
import { routing } from './i18n/routing';
import {
    getAccountLoginLocation,
    REFRESH_TOKEN_COOKIE_NAME,
    SESSION_COOKIE_NAME,
} from './lib/session/constants';

const localize = createMiddleware(routing);

export default function proxy(request: NextRequest) {
    const response = localize(request);

    if (
        (request.method !== 'GET' && request.method !== 'HEAD')
        || response.headers.has('location')
        || request.cookies.get(SESSION_COOKIE_NAME)?.value
        || request.cookies.get(REFRESH_TOKEN_COOKIE_NAME)?.value
    ) {
        return response;
    }

    const [, locale, ...segments] = request.nextUrl.pathname.split('/');
    if (!hasLocale(routing.locales, locale)) return response;

    const path = `/${segments.join('/')}`;
    const section = findAccountSection(path === APP_ROUTES.account ? APP_ROUTES.accountProfile : path);
    if (!section) return response;

    const login = getAccountLoginLocation(section.href);
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = `/${locale}${login.pathname}`;
    loginUrl.search = new URLSearchParams(login.query).toString();
    const redirect = NextResponse.redirect(loginUrl);

    for (const cookie of response.cookies.getAll()) {
        redirect.cookies.set(cookie);
    }

    return redirect;
}

export const config = {
    matcher: '/((?!api|trpc|_next|_vercel|.*\\..*).*)',
};
