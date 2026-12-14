import { createTranslator } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { EMAIL_VERIFICATION_API_TIMEOUT_MS } from '@/features/email-verification/config';
import { routing } from '@/i18n/routing';
import { ACTION_ERROR_CODES, OPERATION_STATUS } from '@/lib/actions';
import { publicApi } from '@/lib/api';
import { API_ERROR_CODES } from '@/lib/api/constants';
import type { RegisterFormData } from '@/lib/schemas';
import esMessages from '@/messages/es.json';

import { registerUser } from './actions';

vi.mock('next-intl/server', () => ({ getTranslations: vi.fn() }));
vi.mock('@/lib/api', async () => ({
  ...(await import('@/lib/api/constants')),
  publicApi: { post: vi.fn() },
}));

const validData: RegisterFormData = {
  nickname: 'Jugador',
  email: 'jugador@example.com',
  password: 'password123',
  confirmPassword: 'password123',
};

beforeEach(() => {
  vi.clearAllMocks();
  const translator = createTranslator({
    locale: 'es',
    messages: esMessages,
    namespace: 'Register.validation',
  });
  vi.mocked(getTranslations).mockResolvedValue(
    translator as Awaited<ReturnType<typeof getTranslations>>,
  );
});

describe('registerUser validation', () => {
  it('rejects invalid data sent directly to the action', async () => {
    const result = await registerUser('es', { ...validData, email: 'invalid' });
    expect(result).toEqual({
      status: OPERATION_STATUS.error,
      error: {
        errorCode: ACTION_ERROR_CODES.validationFailed,
        validationErrors: [esMessages.Register.validation.emailInvalid],
      },
    });
  });

  it('rejects passwords that do not match', async () => {
    const result = await registerUser('es', {
      ...validData,
      confirmPassword: 'another-password',
    });
    expect(result).toEqual({
      status: OPERATION_STATUS.error,
      error: {
        errorCode: ACTION_ERROR_CODES.validationFailed,
        validationErrors: [esMessages.Register.validation.passwordMismatch],
      },
    });
  });

  it('rejects an empty password confirmation', async () => {
    const result = await registerUser('es', {
      ...validData,
      confirmPassword: '',
    });
    expect(result.status).toBe(OPERATION_STATUS.error);
    if (result.status === OPERATION_STATUS.error)
      expect(result.error.validationErrors).toContain(
        esMessages.Register.validation.confirmPasswordRequired,
      );
  });

  it('rejects a malformed payload without crashing', async () => {
    const result = await registerUser('es', {} as RegisterFormData);
    expect(result.status).toBe(OPERATION_STATUS.error);
    if (result.status === OPERATION_STATUS.error)
      expect(result.error.validationErrors?.length).toBeGreaterThan(0);
  });

  it('requests translations for the supported locale', async () => {
    await registerUser('es', { ...validData, email: 'invalid' });
    expect(getTranslations).toHaveBeenCalledExactlyOnceWith({
      locale: 'es',
      namespace: 'Register.validation',
    });
  });

  it('uses the default locale for an unsupported locale', async () => {
    await registerUser('unknown', { ...validData, email: 'invalid' });
    expect(getTranslations).toHaveBeenCalledExactlyOnceWith({
      locale: routing.defaultLocale,
      namespace: 'Register.validation',
    });
  });
});

describe('registerUser request', () => {
  const verification = {
    id: '6f3ab2d6-6c35-4b7e-9d5a-3f0a1e2b4c5d',
    expiresAt: '2026-12-14T12:15:00.000Z',
    resendAvailableAt: '2026-12-14T12:01:00.000Z',
  };

  function respondWith(details: { emailQueued?: boolean; emailSent: boolean }) {
    vi.mocked(publicApi.post).mockResolvedValueOnce({
      status: OPERATION_STATUS.success,
      data: { verification: { ...verification, ...details } },
    });
  }

  it('sends the nickname and email normalized the way the API stores them', async () => {
    respondWith({ emailQueued: true, emailSent: false });

    await registerUser('es', {
      ...validData,
      nickname: '  \uFF2A\uFF55\uFF47\uFF41\uFF44\uFF4F\uFF52   Uno ',
      email: '  Jugador@Example.COM ',
    });

    expect(publicApi.post).toHaveBeenCalledExactlyOnceWith(
      '/auth/register',
      { nickname: 'Jugador Uno', email: 'jugador@example.com', password: validData.password },
      { timeoutMs: EMAIL_VERIFICATION_API_TIMEOUT_MS },
    );
  });

  it('reports a verification email queued for delivery', async () => {
    respondWith({ emailQueued: true, emailSent: false });

    await expect(registerUser('es', validData)).resolves.toEqual({
      status: OPERATION_STATUS.success,
      data: { verificationId: verification.id, emailQueued: true, emailSent: false, resendAvailableAt: verification.resendAvailableAt },
    });
  });

  it('omits the queued flag when the API did not queue the email', async () => {
    respondWith({ emailQueued: false, emailSent: false });

    await expect(registerUser('es', validData)).resolves.toEqual({
      status: OPERATION_STATUS.success,
      data: { verificationId: verification.id, emailSent: false, resendAvailableAt: verification.resendAvailableAt },
    });
  });

  it('rejects an API response without the verification details', async () => {
    vi.mocked(publicApi.post).mockResolvedValueOnce({ status: OPERATION_STATUS.success, data: {} });

    await expect(registerUser('es', validData)).resolves.toEqual({
      status: OPERATION_STATUS.error,
      error: { errorCode: API_ERROR_CODES.invalidResponse },
    });
  });
});
