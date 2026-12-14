import { AUTH_ERROR_CODES, AUTH_NEXT_STEP } from '@ludora/security';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { APP_ROUTES } from '@/config/routes';
import { EMAIL_VERIFICATION_QUERY_PARAMS } from '@/features/email-verification/config';
import { OPERATION_STATUS } from '@/lib/actions';
import { HTTP_STATUS, publicApi } from '@/lib/api';
import { AUTH_RETURN_TO_PARAM } from '@/lib/auth/return-to';

import { sessionCredentials } from '../../../../test/fixtures/session-credentials';
import { SOCIAL_AUTH_QUERY_PARAMS } from '../config';
import { SOCIAL_AUTH_ENDPOINTS } from './config';
import { completeGoogleCallback, handleGoogleCallback } from './google-callback';

const cookieStore = vi.hoisted(() => ({ get: vi.fn(), set: vi.fn(), delete: vi.fn() }));
vi.mock('next/headers', () => ({ cookies: async () => cookieStore }));
vi.mock('@/lib/api', async () => ({
  ...(await import('@/lib/api/constants')),
  publicApi: { post: vi.fn() },
}));

const flow = { flowToken: 'signed-flow-context', state: 'expected-state', locale: 'es' } as const;
const cookieNames = {
  session: 'ludora_session',
  refresh: 'ludora_refresh',
  flow: 'ludora_oauth_flow',
  callback: 'ludora_oauth_callback',
  registration: 'ludora_oauth_registration',
  retry: 'ludora_oauth_retry',
};

function callbackRequest(state: string = flow.state) {
  const url = new URL('http://localhost/api/auth/google/callback');
  url.search = new URLSearchParams({ state, code: 'authorization-code' }).toString();
  return new NextRequest(url);
}

function setCookie(name: string, value: unknown) {
  cookieStore.set(name, JSON.stringify(value));
  cookieStore.set.mockClear();
}

function parseLocation(location: string) {
  return new URL(location, 'http://localhost');
}

async function stageCallback(request: NextRequest) {
  const response = await handleGoogleCallback(request);
  const location = new URL(response.headers.get('Location')!, request.url);
  const callbackId = location.searchParams.get(SOCIAL_AUTH_QUERY_PARAMS.callbackId);

  expect(location.pathname).toBe('/es/complete-google-auth');
  expect(callbackId).toBeTruthy();
  expect(cookieStore.set).toHaveBeenCalledWith(cookieNames.callback, JSON.stringify({
    id: callbackId,
    state: flow.state,
    responseParameters: request.nextUrl.searchParams.toString(),
  }), expect.objectContaining({ httpOnly: true }));
  expect(publicApi.post).not.toHaveBeenCalled();

  return { response, callbackId: callbackId! };
}

beforeEach(() => {
  vi.resetAllMocks();
  const cookies = new Map<string, string>([[cookieNames.flow, JSON.stringify(flow)]]);
  cookieStore.get.mockImplementation((name: string) => {
    const value = cookies.get(name);
    return value ? { value } : undefined;
  });
  cookieStore.set.mockImplementation((name: string, value: string) => {
    cookies.set(name, value);
  });
  vi.mocked(publicApi.post).mockResolvedValue({
    status: OPERATION_STATUS.success,
    data: { nextStep: AUTH_NEXT_STEP.authenticated, ...sessionCredentials },
  });
});

describe('Google browser callback', () => {
  it('rejects mismatched state without consuming the active flow or issuing a session', async () => {
    const response = await handleGoogleCallback(callbackRequest('unrelated-state'));
    const location = new URL(response.headers.get('Location')!, 'http://localhost');

    expect(response.status).toBe(HTTP_STATUS.seeOther);
    expect(location.pathname).toBe('/es/login');
    expect(location.searchParams.get(SOCIAL_AUTH_QUERY_PARAMS.error)).toBe(AUTH_ERROR_CODES.oauthFlowInvalid);
    expect(publicApi.post).not.toHaveBeenCalled();
    expect(cookieStore.set).not.toHaveBeenCalled();
    expect(cookieStore.delete).not.toHaveBeenCalled();
  });

  it('stores an authenticated result in an HttpOnly cookie and redirects without exposing the JWT', async () => {
    const request = callbackRequest();
    const { response, callbackId } = await stageCallback(request);

    const destination = await completeGoogleCallback(callbackId, flow.locale);

    expect(publicApi.post).toHaveBeenCalledExactlyOnceWith(SOCIAL_AUTH_ENDPOINTS.googleCallback, {
      flowToken: flow.flowToken,
      responseParameters: request.nextUrl.searchParams.toString(),
    });
    expect(cookieStore.set).toHaveBeenCalledWith(cookieNames.callback, '', expect.objectContaining({ maxAge: 0 }));
    expect(cookieStore.set).toHaveBeenCalledWith(cookieNames.flow, '', expect.objectContaining({ maxAge: 0 }));
    expect(cookieStore.set).toHaveBeenCalledWith(cookieNames.session, sessionCredentials.accessToken, expect.objectContaining({
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
    }));
    expect(cookieStore.set).toHaveBeenCalledWith(cookieNames.refresh, sessionCredentials.refreshToken, expect.objectContaining({
      httpOnly: true,
      expires: new Date(sessionCredentials.absoluteExpiresAt),
    }));
    expect(destination).toBe('/es');
    expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    expect(response.headers.get('Referrer-Policy')).toBe('no-referrer');
    expect(await response.text()).toBe('');
  });

  it('keeps a new-account grant in an HttpOnly cookie while redirecting to registration', async () => {
    const registration = {
      registrationToken: 'private-registration-grant',
      expiresAt: '2030-01-01T12:10:00.000Z',
      email: 'player@example.com',
      emailVerified: true,
    };
    vi.mocked(publicApi.post).mockResolvedValue({
      status: OPERATION_STATUS.success,
      data: { nextStep: AUTH_NEXT_STEP.completeRegistration, registration },
    });

    const { response, callbackId } = await stageCallback(callbackRequest());

    const destination = await completeGoogleCallback(callbackId, flow.locale);

    expect(cookieStore.set).toHaveBeenCalledWith(cookieNames.registration,
      JSON.stringify({ registrationToken: registration.registrationToken, locale: flow.locale }),
      expect.objectContaining({ httpOnly: true, expires: new Date(registration.expiresAt) }),
    );
    expect(cookieStore.set).toHaveBeenCalledWith(cookieNames.session, '', expect.objectContaining({ maxAge: 0 }));
    expect(cookieStore.set).toHaveBeenCalledWith(cookieNames.refresh, '', expect.objectContaining({ maxAge: 0 }));
    expect(destination).toBe('/es/complete-registration');
    expect(await response.text()).toBe('');
  });

  it('rejects a callback that repeats the state parameter without staging anything', async () => {
    const url = new URL('http://localhost/api/auth/google/callback?state=expected-state&state=expected-state&code=x');

    const response = await handleGoogleCallback(new NextRequest(url));

    expect(parseLocation(response.headers.get('Location')!).searchParams.get(SOCIAL_AUTH_QUERY_PARAMS.error))
      .toBe(AUTH_ERROR_CODES.oauthFlowInvalid);
    expect(cookieStore.set).not.toHaveBeenCalled();
  });

  it('keeps the locale and destination of an expired attempt from the retry cookie', async () => {
    cookieStore.set(cookieNames.flow, '');
    setCookie(cookieNames.retry, { state: 'expired-state', locale: 'en', returnTo: APP_ROUTES.accountProfile });

    const response = await handleGoogleCallback(callbackRequest('expired-state'));
    const location = parseLocation(response.headers.get('Location')!);

    expect(location.pathname).toBe('/en/login');
    expect(location.searchParams.get(SOCIAL_AUTH_QUERY_PARAMS.error)).toBe(AUTH_ERROR_CODES.oauthFlowInvalid);
    expect(location.searchParams.get(AUTH_RETURN_TO_PARAM)).toBe(APP_ROUTES.accountProfile);
  });

  it('refuses a completion whose ID does not match the staged callback', async () => {
    await stageCallback(callbackRequest());

    const destination = parseLocation(await completeGoogleCallback('00000000-0000-4000-8000-000000000000', flow.locale));

    expect(destination.searchParams.get(SOCIAL_AUTH_QUERY_PARAMS.error)).toBe(AUTH_ERROR_CODES.oauthFlowInvalid);
    expect(publicApi.post).not.toHaveBeenCalled();
  });

  it('consumes the staged callback, so a repeated completion cannot reuse it', async () => {
    const { callbackId } = await stageCallback(callbackRequest());

    await completeGoogleCallback(callbackId, flow.locale);
    const repeated = parseLocation(await completeGoogleCallback(callbackId, flow.locale));

    expect(publicApi.post).toHaveBeenCalledOnce();
    expect(repeated.searchParams.get(SOCIAL_AUTH_QUERY_PARAMS.error)).toBe(AUTH_ERROR_CODES.oauthFlowInvalid);
  });

  it('sends an unverified account to email verification and keeps the return destination', async () => {
    setCookie(cookieNames.flow, { ...flow, returnTo: APP_ROUTES.accountProfile });
    const verification = {
      id: '6f3ab2d6-6c35-4b7e-9d5a-3f0a1e2b4c5d',
      expiresAt: '2030-01-01T12:15:00.000Z',
      resendAvailableAt: '2030-01-01T12:01:00.000Z',
    };
    vi.mocked(publicApi.post).mockResolvedValue({
      status: OPERATION_STATUS.success,
      data: { nextStep: AUTH_NEXT_STEP.verifyEmail, verification },
    });
    const { callbackId } = await stageCallback(callbackRequest());

    const destination = parseLocation(await completeGoogleCallback(callbackId, flow.locale));

    expect(destination.pathname).toBe('/es/verify-email');
    expect(destination.searchParams.get(EMAIL_VERIFICATION_QUERY_PARAMS.verificationId)).toBe(verification.id);
    expect(destination.searchParams.get(EMAIL_VERIFICATION_QUERY_PARAMS.resendAvailableAt)).toBe(verification.resendAvailableAt);
    expect(destination.searchParams.get(AUTH_RETURN_TO_PARAM)).toBe(APP_ROUTES.accountProfile);
    expect(cookieStore.set).toHaveBeenCalledWith(cookieNames.session, '', expect.objectContaining({ maxAge: 0 }));
  });

  it('returns an API failure to login after consuming the attempt', async () => {
    vi.mocked(publicApi.post).mockResolvedValue({
      status: OPERATION_STATUS.error,
      error: { errorCode: AUTH_ERROR_CODES.oauthUnavailable, statusCode: HTTP_STATUS.serviceUnavailable },
    });
    const { callbackId } = await stageCallback(callbackRequest());

    const destination = parseLocation(await completeGoogleCallback(callbackId, flow.locale));

    expect(destination.pathname).toBe('/es/login');
    expect(destination.searchParams.get(SOCIAL_AUTH_QUERY_PARAMS.error)).toBe(AUTH_ERROR_CODES.oauthUnavailable);
    expect(cookieStore.set).toHaveBeenCalledWith(cookieNames.callback, '', expect.objectContaining({ maxAge: 0 }));
    expect(cookieStore.set).toHaveBeenCalledWith(cookieNames.flow, '', expect.objectContaining({ maxAge: 0 }));
  });
});
