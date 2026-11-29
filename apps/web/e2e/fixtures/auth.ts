import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import path from 'node:path';

import { expect, test as base } from '@playwright/test';
import { z } from 'zod';

import { MILLISECONDS_PER_SECOND } from '../../src/lib/time/constants';
import {
  E2E_API_URL as API_URL,
  E2E_CLIENT_IP_HEADER,
  E2E_INTERNAL_API_SECRET,
  E2E_PROXY_URL as PROXY_URL,
} from '../config';
import { deleteVerificationEmails, waitForVerificationEmail } from './mailpit';

export { API_URL, PROXY_URL };
export const SESSION_COOKIE = 'ludora_session';
export const REFRESH_COOKIE = 'ludora_refresh';
const ACCOUNT_FIXTURE_TIMEOUT_MS = 10_000;
const JWT_PAYLOAD_INDEX = 1;
const NICKNAME_PREFIX = 'E2E';

export type TestCredentials = {
  email: string;
  nickname: string;
  password: string;
};
type TestAccount = TestCredentials & { id: string };
type PendingAccount = TestAccount & {
  verificationId: string;
  resendAvailableAt: string;
};

const registrationSchema = z.object({
  user: z.object({ id: z.uuid() }),
  verification: z.object({
    id: z.uuid(),
    emailSent: z.literal(false),
    emailQueued: z.literal(true),
    resendAvailableAt: z.iso.datetime(),
  }),
});
const verifiedAccountSchema = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.base64url().min(1),
  absoluteExpiresAt: z.iso.datetime(),
  user: z.object({ id: z.uuid() }),
});
const accessTokenPayloadSchema = z.object({
  exp: z.number().int().positive(),
});

function getTokenExpiresAtSeconds(accessToken: string): number {
  const payload = accessToken.split('.')[JWT_PAYLOAD_INDEX];

  if (!payload) throw new Error('The test API must return a JWT with an expiration.');

  let data: unknown;

  try {
    data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  } catch {
    throw new Error('The test API returned an invalid JWT payload.');
  }

  return accessTokenPayloadSchema.parse(data).exp;
}

function createTestClientIp() {
  const groups = randomUUID().replaceAll('-', '').match(/.{4}/gu)!;
  return `2001:db8:${groups.slice(2).join(':')}`;
}

// Playwright loads fixtures as CommonJS, so ESM-only workspace packages are imported dynamically.
async function createCredentials(): Promise<TestCredentials> {
  const { AUTH_VALIDATION } = await import('@ludora/contracts/auth');
  const identity = randomUUID();
  const nicknameIdLength = AUTH_VALIDATION.nicknameMaxLength - NICKNAME_PREFIX.length;
  return {
    email: `e2e-${identity}@example.test`,
    nickname: `${NICKNAME_PREFIX}${identity.replaceAll('-', '').slice(0, nicknameIdLength)}`,
    password: `E2E-${randomUUID()}`,
  };
}

// Direct API calls act as the trusted Next server, which signs every request.
async function getInternalApiHeaders() {
  const { INTERNAL_REQUEST_HEADERS } = await import('@ludora/security');
  return { [INTERNAL_REQUEST_HEADERS.secret]: E2E_INTERNAL_API_SECRET };
}

function runAccountFixture(
  operation: 'delete' | 'expired-token' | 'expire-password-reset',
  account: Pick<TestCredentials, 'email'> & { id?: string },
): Promise<string> {
  const apiDirectory = path.resolve(process.cwd(), '../api');
  return new Promise((resolve, reject) => {
    const child = execFile(
      process.execPath,
      [path.join(apiDirectory, 'test/fixtures/auth-fixture.mjs'), operation],
      {
        cwd: apiDirectory,
        timeout: ACCOUNT_FIXTURE_TIMEOUT_MS,
      },
      (error, stdout) => {
        if (error)
          reject(new Error(`Local account fixture failed: ${operation}`));
        else resolve(stdout);
      },
    );
    child.stdin!.end(JSON.stringify({ id: account.id, email: account.email }));
  });
}

export function createExpiredToken(account: TestAccount) {
  return runAccountFixture('expired-token', account);
}

export function expirePasswordReset(account: TestAccount) {
  return runAccountFixture('expire-password-reset', account);
}

export const test = base.extend<
  {
    clientIp: string;
    apiMode: (mode: 'healthy' | 'unavailable' | 'delayed') => Promise<void>;
    registrationAccount: TestCredentials;
    pendingAccount: PendingAccount;
  },
  { testAccount: TestAccount }
>({
  clientIp: async ({}, provide) => {
    await provide(createTestClientIp());
  },
  extraHTTPHeaders: async ({ clientIp }, provide) => {
    await provide({ [E2E_CLIENT_IP_HEADER]: clientIp });
  },
  // Browser pages keep the plain headers above; only API request contexts are signed.
  request: async ({ playwright, baseURL, extraHTTPHeaders }, provide) => {
    const request = await playwright.request.newContext({
      baseURL,
      extraHTTPHeaders: { ...extraHTTPHeaders, ...(await getInternalApiHeaders()) },
    });
    try {
      await provide(request);
    } finally {
      await request.dispose();
    }
  },
  testAccount: [
    async ({ playwright }, provide) => {
      const api = await playwright.request.newContext({
        baseURL: API_URL,
        extraHTTPHeaders: {
          [E2E_CLIENT_IP_HEADER]: createTestClientIp(),
          ...(await getInternalApiHeaders()),
        },
      });
      const credentials = await createCredentials();
      let id: string | undefined;
      try {
        const response = await api.post('/auth/register', { data: credentials });
        expect(response.status()).toBe(201);
        const { user, verification } = registrationSchema.parse(await response.json());
        id = user.id;
        const { code } = await waitForVerificationEmail(api, credentials.email);
        const confirmation = await api.post('/auth/verify-email', {
          data: { verificationId: verification.id, code },
        });
        expect(confirmation.status()).toBe(200);
        const authenticated = verifiedAccountSchema.parse(await confirmation.json());
        expect(authenticated.user.id).toBe(id);
        await provide({ ...credentials, id });
      } finally {
        try {
          await runAccountFixture('delete', { ...credentials, id });
        } finally {
          try {
            await deleteVerificationEmails(api, credentials.email);
          } finally {
            await api.dispose();
          }
        }
      }
    },
    { scope: 'worker' },
  ],

  registrationAccount: async ({ playwright }, provide) => {
    const credentials = await createCredentials();
    const api = await playwright.request.newContext();
    try {
      await provide(credentials);
    } finally {
      try {
        await runAccountFixture('delete', credentials);
      } finally {
        try {
          await deleteVerificationEmails(api, credentials.email);
        } finally {
          await api.dispose();
        }
      }
    }
  },

  pendingAccount: async ({ request, registrationAccount }, provide) => {
    const response = await request.post(`${API_URL}/auth/register`, {
      data: registrationAccount,
    });
    expect(response.status()).toBe(201);
    const { user, verification } = registrationSchema.parse(await response.json());
    await provide({
      ...registrationAccount,
      id: user.id,
      verificationId: verification.id,
      resendAvailableAt: verification.resendAvailableAt,
    });
  },

  storageState: async ({ playwright, testAccount, extraHTTPHeaders }, provide, testInfo) => {
    if (testInfo.project.name !== 'signed-in') {
      await provide({ cookies: [], origins: [] });
      return;
    }

    const api = await playwright.request.newContext({
      baseURL: API_URL,
      extraHTTPHeaders: { ...extraHTTPHeaders, ...(await getInternalApiHeaders()) },
    });
    const scope = {
      domain: 'localhost',
      path: '/',
      httpOnly: true,
      secure: false,
      sameSite: 'Lax',
    } as const;
    try {
      const response = await api.post('/auth/login', {
        data: { email: testAccount.email, password: testAccount.password },
      });
      expect(response.status()).toBe(200);
      const session = verifiedAccountSchema.parse(await response.json());
      expect(session.user.id).toBe(testAccount.id);
      await provide({
        cookies: [
          {
            ...scope,
            name: SESSION_COOKIE,
            value: session.accessToken,
            expires: getTokenExpiresAtSeconds(session.accessToken),
          },
          {
            ...scope,
            name: REFRESH_COOKIE,
            value: session.refreshToken,
            expires: Date.parse(session.absoluteExpiresAt) / MILLISECONDS_PER_SECOND,
          },
        ],
        origins: [],
      });
    } finally {
      await api.dispose();
    }
  },

  apiMode: [
    async ({ request, clientIp }, provide) => {
      const setMode = async (mode: 'healthy' | 'unavailable' | 'delayed') => {
        const response = await request.post(`${PROXY_URL}/__control`, {
          data: { mode, clientIp },
        });
        expect(response.ok()).toBe(true);
      };
      await setMode('healthy');
      try {
        await provide(setMode);
      } finally {
        await setMode('healthy');
      }
    },
    { auto: true },
  ],
});

export { expect };
