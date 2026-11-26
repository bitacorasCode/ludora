import 'server-only';

import { randomUUID } from 'node:crypto';

import { AUTH_ERROR_CODES, AUTH_NEXT_STEP } from '@ludora/contracts/auth';
import type { NextRequest } from 'next/server';

import { APP_ROUTES } from '@/config/routes';
import { EMAIL_VERIFICATION_QUERY_PARAMS } from '@/features/email-verification/config';
import { getPathname } from '@/i18n/navigation';
import { resolveLocale } from '@/i18n/resolve-locale';
import { type Locale, LOCALE_COOKIE_NAME, routing } from '@/i18n/routing';
import { type ActionError, OPERATION_STATUS } from '@/lib/actions';
import { HTTP_STATUS, publicApi } from '@/lib/api';
import { parseApiResponse } from '@/lib/api/parse-api-response';
import { AUTH_RETURN_TO_PARAM, type AuthReturnTo } from '@/lib/auth/return-to';
import { createSession, deleteSession } from '@/lib/session';

import { SOCIAL_AUTH_QUERY_PARAMS } from '../config';
import { getSocialAuthErrorLocation } from '../locations';
import { SOCIAL_AUTH_ENDPOINTS } from './config';
import {
    createOAuthCallbackCookie,
    createOAuthRegistrationCookie,
    deleteOAuthCallbackCookie,
    deleteOAuthFlowCookie,
    deleteOAuthRegistrationCookie,
    deleteOAuthRetryCookie,
    getOAuthCallbackCookie,
    getOAuthFlowCookie,
    getOAuthRetryContext,
} from './cookies';
import { socialAuthCallbackResponseSchema } from './schemas';

const CALLBACK_RESPONSE_HEADERS = {
    'Cache-Control': 'private, no-store',
    'Referrer-Policy': 'no-referrer',
} as const;

function redirectResponse(location: string) {
    return new Response(null, {
        status: HTTP_STATUS.seeOther,
        headers: { ...CALLBACK_RESPONSE_HEADERS, Location: location },
    });
}

function errorLocation(error: ActionError, locale: Locale, returnTo?: AuthReturnTo) {
    return getPathname({ locale, href: getSocialAuthErrorLocation(error, returnTo) });
}

export async function handleGoogleCallback(request: NextRequest): Promise<Response> {
    const flow = await getOAuthFlowCookie();
    const states = request.nextUrl.searchParams.getAll('state');
    const state = states.length === 1 ? states[0] : undefined;

    if (!flow || state !== flow.state) {
        const retry = await getOAuthRetryContext(state);
        const locale = retry?.locale ?? flow?.locale ?? resolveLocale(
            request.cookies.get(LOCALE_COOKIE_NAME)?.value ?? routing.defaultLocale,
        );

        return redirectResponse(errorLocation({ errorCode: AUTH_ERROR_CODES.oauthFlowInvalid }, locale, retry?.returnTo));
    }

    const { locale } = flow;
    const callbackId = randomUUID();
    const saved = await createOAuthCallbackCookie({
        id: callbackId,
        state: flow.state,
        responseParameters: request.nextUrl.searchParams.toString(),
    });

    if (!saved) {
        return redirectResponse(errorLocation({ errorCode: AUTH_ERROR_CODES.oauthFlowInvalid }, locale, flow.returnTo));
    }

    return redirectResponse(getPathname({
        locale,
        href: {
            pathname: APP_ROUTES.completeGoogleAuth,
            query: { [SOCIAL_AUTH_QUERY_PARAMS.callbackId]: callbackId },
        },
    }));
}

async function readGoogleCallback(callbackId: string) {
    const [flow, callback] = await Promise.all([getOAuthFlowCookie(), getOAuthCallbackCookie()]);
    const matchingCallback = callback?.id === callbackId ? callback : null;

    return {
        flow: matchingCallback && matchingCallback.state === flow?.state ? flow : null,
        callback: matchingCallback,
    };
}

export async function getGoogleCallbackUnavailableLocation(callbackId: string, fallbackLocale: Locale): Promise<string> {
    const { flow, callback } = await readGoogleCallback(callbackId);
    const context = flow ?? await getOAuthRetryContext(callback?.state);

    return errorLocation(
        { errorCode: AUTH_ERROR_CODES.oauthUnavailable },
        context?.locale ?? fallbackLocale,
        context?.returnTo,
    );
}

export async function completeGoogleCallback(callbackId: string, fallbackLocale: Locale): Promise<string> {
    const { flow, callback } = await readGoogleCallback(callbackId);

    if (!flow || !callback) {
        const retry = await getOAuthRetryContext(callback?.state);

        return errorLocation({ errorCode: AUTH_ERROR_CODES.oauthFlowInvalid }, retry?.locale ?? fallbackLocale, retry?.returnTo);
    }

    const { locale } = flow;
    await deleteOAuthCallbackCookie();
    await deleteOAuthFlowCookie();
    await deleteOAuthRetryCookie();

    const result = await publicApi.post(SOCIAL_AUTH_ENDPOINTS.googleCallback, {
        flowToken: flow.flowToken,
        responseParameters: callback.responseParameters,
    });
    const parsed = parseApiResponse(result, socialAuthCallbackResponseSchema);

    if (parsed.status === OPERATION_STATUS.error) {
        return errorLocation(parsed.error, locale, flow.returnTo);
    }

    const response = parsed.data;

    if (response.nextStep === AUTH_NEXT_STEP.authenticated) {
        await createSession(response);
        await deleteOAuthRegistrationCookie();

        return getPathname({ locale, href: flow.returnTo ?? APP_ROUTES.home });
    }

    await deleteSession();

    if (response.nextStep === AUTH_NEXT_STEP.verifyEmail) {
        await deleteOAuthRegistrationCookie();

        return getPathname({
            locale,
            href: {
                pathname: APP_ROUTES.verifyEmail,
                query: {
                    [EMAIL_VERIFICATION_QUERY_PARAMS.verificationId]: response.verification.id,
                    [EMAIL_VERIFICATION_QUERY_PARAMS.resendAvailableAt]: response.verification.resendAvailableAt,
                    ...(flow.returnTo && { [AUTH_RETURN_TO_PARAM]: flow.returnTo }),
                },
            },
        });
    }

    const { registrationToken, expiresAt } = response.registration;
    await createOAuthRegistrationCookie({ registrationToken, expiresAt, locale, returnTo: flow.returnTo });

    return getPathname({ locale, href: APP_ROUTES.completeRegistration });
}
