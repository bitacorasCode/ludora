import { randomUUID } from 'node:crypto';

import type { APIRequestContext, BrowserContext, Locator, Page } from '@playwright/test';

import { APP_ROUTES } from '../../src/config/routes';
import messages from '../../src/messages/es.json';
import { E2E_CLIENT_IP_HEADER } from '../config';
import {
  API_URL,
  createApiContext,
  createCredentials,
  createTestClientIp,
  deleteTestAccount,
  expect,
  getSessionCookies,
  registerVerifiedAccount,
  runApiFixture,
  test as base,
  type TestAccount,
  type TestCredentials,
} from './auth';

export const roomCopy = messages.Rooms;

export type RoomPlayer = { context: BrowserContext; page: Page };
export type SignedInPlayer = RoomPlayer & { account: TestAccount };
export type Players = {
  signedIn: () => Promise<SignedInPlayer>;
  guest: () => Promise<RoomPlayer>;
};
export type HostedRoom = { roomId: string; roomPath: string; invitationUrl: string; hostEmail: string };

/**
 * Every player gets a browser context and its own client IP. Signed-in players use fresh
 * accounts whose verification already opened a session, so no test spends the shared
 * account's login allowance.
 */
export const test = base.extend<{ players: Players }>({
  players: async ({ browser, baseURL, playwright }, provide) => {
    const api = await createApiContext(playwright);
    const contexts: BrowserContext[] = [];
    const accounts: (TestCredentials & { id?: string })[] = [];

    async function open(cookies: ReturnType<typeof getSessionCookies> = []): Promise<RoomPlayer> {
      const context = await browser.newContext({
        baseURL,
        locale: 'es-CL',
        reducedMotion: 'reduce',
        permissions: ['clipboard-read', 'clipboard-write'],
        extraHTTPHeaders: { [E2E_CLIENT_IP_HEADER]: createTestClientIp() },
        storageState: { cookies, origins: [] },
      });
      contexts.push(context);
      return { context, page: await context.newPage() };
    }

    try {
      await provide({
        async signedIn() {
          const credentials: TestCredentials & { id?: string } = await createCredentials();
          accounts.push(credentials);
          const { account, session } = await registerVerifiedAccount(api, credentials);
          credentials.id = account.id;
          return { ...await open(getSessionCookies(session)), account };
        },
        guest: () => open(),
      });
    } finally {
      await Promise.all(contexts.map((context) => context.close()));
      for (const account of accounts) await deleteTestAccount(api, account);
      await api.dispose();
    }
  },
});

export { expect };

export function button(page: Page, name: string) {
  return page.getByRole('button', { name, exact: true });
}

export function memberCount(page: Page, occupied: number, capacity = 6) {
  return page.getByText(
    roomCopy.members.count.replace('{occupied}', String(occupied)).replace('{capacity}', String(capacity)),
    { exact: true },
  );
}

export function guestName(page: Page, number: number) {
  return page.getByText(roomCopy.members.guestAlias.replace('{number}', String(number)), { exact: true });
}

/** Resolves once the page's room event stream opens, so later changes reach it at once. */
export async function watchEventStream(page: Page) {
  const { EVENT_STREAM_PATH } = await import('@ludora/contracts/events');
  return page.waitForResponse((response) => new URL(response.url()).pathname === EVENT_STREAM_PATH && response.ok());
}

/** Creates a private room and copies its invitation with the host's own button. */
export async function createRoom({ page, account }: SignedInPlayer): Promise<HostedRoom> {
  await page.goto(`/es${APP_ROUTES.games}`);
  const streamOpened = watchEventStream(page);
  await button(page, roomCopy.create.action).click();
  await expect(page).toHaveURL(/\/es\/rooms\/[^/]+$/u);
  await streamOpened;
  const roomPath = new URL(page.url()).pathname;
  return {
    roomId: roomPath.split('/').at(-1)!,
    roomPath,
    invitationUrl: await copyInvitation(page),
    hostEmail: account.email,
  };
}

export async function copyInvitation(page: Page) {
  await button(page, roomCopy.invite.copy).click();
  await expect(page.getByText(roomCopy.invite.copied, { exact: true })).toBeVisible();
  return page.evaluate(() => navigator.clipboard.readText());
}

export async function joinFromInvitation(page: Page, invitationUrl: string, action: string) {
  await page.goto(invitationUrl);
  await button(page, action).click();
}

export async function joinRoom(page: Page, room: HostedRoom, action: string) {
  const streamOpened = watchEventStream(page);
  await joinFromInvitation(page, room.invitationUrl, action);
  await expect(page).toHaveURL(room.roomPath);
  await streamOpened;
}

export async function confirmDialog(page: Page, trigger: Locator, action: string) {
  await trigger.click();
  await page.getByRole('alertdialog').getByRole('button', { name: action, exact: true }).click();
}

/** Seats a guest without a browser, for rooms that need more players than the test drives. */
export async function joinGuestThroughApi(request: APIRequestContext, room: HostedRoom) {
  const inviteCode = new URL(room.invitationUrl).pathname.split('/').at(-1);
  const joined = await request.post(`${API_URL}/rooms/join/guest`, { data: { guestCredential: randomUUID(), inviteCode } });
  expect(joined.status()).toBe(200);
}

type RoomFixtureOperation = 'disconnect-guest' | 'abandon-guest' | 'expire-room';

/** Ages presence data in the local database instead of waiting minutes for the real cutoffs. */
export async function ageRoom(operation: RoomFixtureOperation, room: HostedRoom, guestNumber?: number) {
  await runApiFixture('room-fixture.mjs', operation, { roomId: room.roomId, hostEmail: room.hostEmail, guestNumber });
}
