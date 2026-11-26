import 'server-only';

import { cookies } from 'next/headers';
import { z } from 'zod';

import { NODE_ENVIRONMENT } from '@/config/environment';
import { findAccountSection } from '@/config/routes';
import { MILLISECONDS_PER_SECOND } from '@/lib/time';

import { oauthCallbackCookieSchema, oauthFlowCookieSchema, oauthRegistrationCookieSchema, oauthRetryCookieSchema } from './schemas';

const EXPIRED_COOKIE_MAX_AGE_SECONDS = 0;
const OAUTH_CALLBACK_TTL_SECONDS = 120;
const MAX_OAUTH_CALLBACK_COOKIE_VALUE_BYTES = 3_500;
const OAUTH_COOKIE_NAMES = {
    callback: {
        production: '__Host-ludora_oauth_callback',
        local: 'ludora_oauth_callback',
    },
    flow: {
        production: '__Host-ludora_oauth_flow',
        local: 'ludora_oauth_flow',
    },
    registration: {
        production: '__Host-ludora_oauth_registration',
        local: 'ludora_oauth_registration',
    },
    retry: {
        production: '__Host-ludora_oauth_retry',
        local: 'ludora_oauth_retry',
    },
} as const;

type CookieKind = keyof typeof OAUTH_COOKIE_NAMES;

function getCookieSettings(kind: CookieKind) {
    const secure = process.env.NODE_ENV === NODE_ENVIRONMENT.production;

    return {
        name: secure ? OAUTH_COOKIE_NAMES[kind].production : OAUTH_COOKIE_NAMES[kind].local,
        options: { httpOnly: true, secure, sameSite: 'lax', path: '/' } as const,
    };
}

async function readCookie<TSchema extends z.ZodType>(
    kind: CookieKind,
    schema: TSchema,
): Promise<z.output<TSchema> | null> {
    const cookieStore = await cookies();
    const raw = cookieStore.get(getCookieSettings(kind).name)?.value;

    if (!raw) return null;

    let data: unknown;

    try {
        data = JSON.parse(raw);
    } catch {
        return null;
    }

    const result = schema.safeParse(data);

    return result.success ? result.data : null;
}

async function writeCookie(kind: CookieKind, data: unknown, expiresAt?: string) {
    const cookieStore = await cookies();
    const { name, options } = getCookieSettings(kind);

    cookieStore.set(name, JSON.stringify(data), {
        ...options,
        expires: expiresAt ? new Date(expiresAt) : undefined,
    });
}

async function deleteCookie(kind: CookieKind) {
    const cookieStore = await cookies();
    const { name, options } = getCookieSettings(kind);

    cookieStore.set(name, '', {
        ...options,
        maxAge: EXPIRED_COOKIE_MAX_AGE_SECONDS,
    });
}

export async function createOAuthFlowCookie({
    expiresAt,
    ...data
}: z.infer<typeof oauthFlowCookieSchema> & { expiresAt: string }) {
    await writeCookie('flow', data, expiresAt);

    const { state, locale, returnTo } = data;
    await writeCookie('retry', { state, locale, returnTo: findAccountSection(returnTo)?.href });
}

export function getOAuthFlowCookie() {
    return readCookie('flow', oauthFlowCookieSchema);
}

export function deleteOAuthFlowCookie() {
    return deleteCookie('flow');
}

export async function getOAuthRetryContext(state?: string) {
    if (!state) return null;

    const context = await readCookie('retry', oauthRetryCookieSchema);

    return context?.state === state ? context : null;
}

export function deleteOAuthRetryCookie() {
    return deleteCookie('retry');
}

export async function createOAuthCallbackCookie(data: z.infer<typeof oauthCallbackCookieSchema>) {
    if (encodeURIComponent(JSON.stringify(data)).length > MAX_OAUTH_CALLBACK_COOKIE_VALUE_BYTES) {
        return false;
    }

    const expiresAt = new Date(Date.now() + OAUTH_CALLBACK_TTL_SECONDS * MILLISECONDS_PER_SECOND);
    await writeCookie('callback', data, expiresAt.toISOString());

    return true;
}

export function getOAuthCallbackCookie() {
    return readCookie('callback', oauthCallbackCookieSchema);
}

export function deleteOAuthCallbackCookie() {
    return deleteCookie('callback');
}

export function createOAuthRegistrationCookie({
    expiresAt,
    ...data
}: z.infer<typeof oauthRegistrationCookieSchema> & { expiresAt: string }) {
    return writeCookie('registration', data, expiresAt);
}

export function getOAuthRegistrationCookie() {
    return readCookie('registration', oauthRegistrationCookieSchema);
}

export function deleteOAuthRegistrationCookie() {
    return deleteCookie('registration');
}
