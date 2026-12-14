import { AUTH_ERROR_CODES } from '@ludora/contracts/auth';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { OPERATION_STATUS } from '@/lib/actions';
import { API_ERROR_CODES, authenticatedApi, HTTP_STATUS, publicApi } from '@/lib/api';
import { fetchCurrentUser } from '@/lib/auth/get-current-user';

import { currentUser } from '../../../test/fixtures/current-user';
import { sessionCredentials } from '../../../test/fixtures/session-credentials';
import { recordSessionActivity, refreshSession } from './actions';
import { SESSION_REFRESH_OUTCOME } from './refresh-result';
import { createSession, deleteSession, getRefreshToken, getSessionToken } from './session';

vi.mock('@/lib/api', async () => ({
  ...(await import('@/lib/api/constants')),
  authenticatedApi: { post: vi.fn() },
  publicApi: { post: vi.fn() },
}));
vi.mock('@/lib/auth/get-current-user', () => ({ fetchCurrentUser: vi.fn() }));
vi.mock('./session', () => ({
  createSession: vi.fn(),
  deleteSession: vi.fn(),
  getRefreshToken: vi.fn(),
  getSessionToken: vi.fn(),
}));
vi.mock('next/navigation', () => ({ redirect: vi.fn(), RedirectType: { replace: 'replace' } }));
vi.mock('@/i18n/navigation', () => ({ getPathname: vi.fn() }));

const NOW = new Date('2026-12-14T12:00:00.000Z');
const MINUTE_MS = 60_000;
const refreshToken = 'current-refresh-token';
const HTTP_CONFLICT = 409;
const authenticationFailure = {
  status: OPERATION_STATUS.error,
  error: { errorCode: API_ERROR_CODES.authenticationRequired, statusCode: HTTP_STATUS.unauthorized },
} as const;

/** A JWT whose payload only carries the expiration the action reads. */
function accessTokenExpiringIn(milliseconds: number) {
  const payload = Buffer.from(JSON.stringify({ exp: (NOW.getTime() + milliseconds) / 1000 })).toString('base64url');
  return `header.${payload}.signature`;
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
  vi.mocked(getRefreshToken).mockResolvedValue(refreshToken);
  vi.mocked(authenticatedApi.post).mockResolvedValue({ status: OPERATION_STATUS.success, data: null });
  vi.mocked(publicApi.post).mockResolvedValue({ status: OPERATION_STATUS.success, data: sessionCredentials });
});

afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe('recordSessionActivity', () => {
  it('records activity without renewing a token far from its expiration', async () => {
    vi.mocked(getSessionToken).mockResolvedValue(accessTokenExpiringIn(25 * MINUTE_MS));

    await expect(recordSessionActivity()).resolves.toEqual({ status: OPERATION_STATUS.success, data: null });
    expect(authenticatedApi.post).toHaveBeenCalledExactlyOnceWith('/auth/activity', undefined);
    expect(publicApi.post).not.toHaveBeenCalled();
  });

  it('renews the credentials early when the access token expires within ten minutes', async () => {
    vi.mocked(getSessionToken).mockResolvedValue(accessTokenExpiringIn(10 * MINUTE_MS));

    await recordSessionActivity();

    expect(publicApi.post).toHaveBeenCalledExactlyOnceWith('/auth/refresh', { refreshToken });
    expect(createSession).toHaveBeenCalledExactlyOnceWith(sessionCredentials, { isRotation: true });
  });

  it('keeps the current cookies when the early renewal fails', async () => {
    vi.mocked(getSessionToken).mockResolvedValue(accessTokenExpiringIn(MINUTE_MS));
    vi.mocked(publicApi.post).mockResolvedValue({
      status: OPERATION_STATUS.error,
      error: { errorCode: API_ERROR_CODES.unavailable, statusCode: HTTP_STATUS.serviceUnavailable },
    });

    await expect(recordSessionActivity()).resolves.toEqual({ status: OPERATION_STATUS.success, data: null });
    expect(createSession).not.toHaveBeenCalled();
    expect(deleteSession).not.toHaveBeenCalled();
  });

  it('neither renews nor reports success when the API rejects the activity', async () => {
    vi.mocked(authenticatedApi.post).mockResolvedValue(authenticationFailure);

    await expect(recordSessionActivity()).resolves.toEqual(authenticationFailure);
    expect(publicApi.post).not.toHaveBeenCalled();
  });

  it('ignores an access token it cannot read', async () => {
    vi.mocked(getSessionToken).mockResolvedValue('not-a-jwt');

    await recordSessionActivity();

    expect(publicApi.post).not.toHaveBeenCalled();
  });
});

describe('refreshSession', () => {
  beforeEach(() => {
    vi.mocked(fetchCurrentUser).mockResolvedValue(authenticationFailure);
  });

  it('keeps an access token the API still accepts', async () => {
    vi.mocked(fetchCurrentUser).mockResolvedValue({ status: OPERATION_STATUS.success, data: currentUser });

    await expect(refreshSession()).resolves.toEqual({ status: OPERATION_STATUS.success, data: SESSION_REFRESH_OUTCOME.active });
    expect(publicApi.post).not.toHaveBeenCalled();
  });

  it('rotates both credentials after an authentication failure', async () => {
    await expect(refreshSession()).resolves.toEqual({ status: OPERATION_STATUS.success, data: SESSION_REFRESH_OUTCOME.renewed });
    expect(createSession).toHaveBeenCalledExactlyOnceWith(sessionCredentials, { isRotation: true });
  });

  it('ends the session without a refresh cookie', async () => {
    vi.mocked(getRefreshToken).mockResolvedValue(undefined);

    await expect(refreshSession()).resolves.toEqual({ status: OPERATION_STATUS.success, data: SESSION_REFRESH_OUTCOME.ended });
    expect(publicApi.post).not.toHaveBeenCalled();
  });

  it('clears the cookies only when the API rejects the refresh token itself', async () => {
    vi.mocked(publicApi.post).mockResolvedValue({
      status: OPERATION_STATUS.error,
      error: { errorCode: AUTH_ERROR_CODES.invalidToken, statusCode: HTTP_STATUS.unauthorized },
    });

    await expect(refreshSession()).resolves.toEqual({ status: OPERATION_STATUS.success, data: SESSION_REFRESH_OUTCOME.ended });
    expect(deleteSession).toHaveBeenCalledOnce();
  });

  it.each([
    ['a rotation that another tab already made', { errorCode: AUTH_ERROR_CODES.refreshTokenAlreadyRotated, statusCode: HTTP_CONFLICT }],
    ['an unavailable service', { errorCode: API_ERROR_CODES.unavailable, statusCode: HTTP_STATUS.serviceUnavailable }],
  ])('keeps the cookies after %s', async (_case, error) => {
    const failure = { status: OPERATION_STATUS.error, error } as const;
    vi.mocked(publicApi.post).mockResolvedValue(failure);

    await expect(refreshSession()).resolves.toEqual(failure);
    expect(deleteSession).not.toHaveBeenCalled();
    expect(createSession).not.toHaveBeenCalled();
  });

  it('reports a failed user lookup without touching the session', async () => {
    const outage = { status: OPERATION_STATUS.error, error: { errorCode: API_ERROR_CODES.unavailable } } as const;
    vi.mocked(fetchCurrentUser).mockResolvedValue(outage);

    await expect(refreshSession()).resolves.toEqual(outage);
    expect(publicApi.post).not.toHaveBeenCalled();
    expect(deleteSession).not.toHaveBeenCalled();
  });
});
