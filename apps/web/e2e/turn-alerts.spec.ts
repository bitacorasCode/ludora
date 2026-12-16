import type { BrowserContext, Page } from '@playwright/test';

import { APP_ROUTES } from '../src/config/routes';
import messages from '../src/messages/es.json';
import { defendCopy, prepareTurn, readMatch, startMatch } from './fixtures/defend-the-attack';
import { button, expect, test } from './fixtures/rooms';

const switchCopy = messages.TurnNotificationsSwitch;
const alertCopy = messages.TurnAlert;
// Shorter than every polling interval, so only the event stream can deliver the turn in time.
const LIVE_UPDATE_TIMEOUT_MS = 5_000;

test.describe.configure({ timeout: 90_000 });
test.use({ actionTimeout: 10_000, navigationTimeout: 15_000, trace: 'off', screenshot: 'off' });

type ShownNotification = { title: string; body?: string };

/**
 * Replaces the Notification API with one that answers the permission prompt with `answer` and
 * records what the page shows, since headless browsers never display system notifications.
 */
async function stubNotifications(context: BrowserContext, answer: NotificationPermission) {
  await context.addInitScript((permission) => {
    const PERMISSION_KEY = 'e2e:notification-permission';
    const shown: { title: string; body?: string }[] = [];

    class TestNotification extends EventTarget {
      static get permission() {
        return localStorage.getItem(PERMISSION_KEY) ?? 'default';
      }

      static async requestPermission() {
        localStorage.setItem(PERMISSION_KEY, permission);
        return permission;
      }

      constructor(title: string, options?: NotificationOptions) {
        super();
        shown.push({ title, body: options?.body });
      }

      close() {}
    }

    Object.assign(window, { Notification: TestNotification, shownNotifications: shown });
  }, answer);
}

function shownNotifications(page: Page) {
  return page.evaluate(() => (window as unknown as { shownNotifications: ShownNotification[] }).shownNotifications);
}

/** Headless pages always count as visible, so the test reports the tab as hidden or shown itself. */
async function setTabVisibility(page: Page, visibility: DocumentVisibilityState) {
  await page.evaluate((state) => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state });
    document.dispatchEvent(new Event('visibilitychange'));
  }, visibility);
}

async function turnOnNotifications(page: Page) {
  await page.goto(`/es${APP_ROUTES.preferences}`);
  const toggle = page.getByRole('switch', { name: switchCopy.label });
  // The sound switch shares the same status words, so read the text beside this switch.
  const status = toggle.locator('xpath=..');
  await expect(status).toHaveText(switchCopy.off);
  await toggle.click();
  return { toggle, status };
}

test('turns notifications on after the browser grants permission', async ({ players }) => {
  const { context, page } = await players.guest();
  await stubNotifications(context, 'granted');

  const { toggle, status } = await turnOnNotifications(page);

  await expect(toggle).toBeChecked();
  await expect(status).toHaveText(switchCopy.on);
  await page.reload();
  await expect(status).toHaveText(switchCopy.on);
});

test('explains that the browser blocked notifications', async ({ players }) => {
  const { context, page } = await players.guest();
  await stubNotifications(context, 'denied');

  const { toggle, status } = await turnOnNotifications(page);

  await expect(status).toHaveText(switchCopy.blocked);
  await expect(toggle).toBeDisabled();
  await expect(toggle).not.toBeChecked();
});

test('calls a player back to a turn that started while they were away', async ({ players, request }) => {
  const match = await startMatch(players, request);
  const { guest, host } = match;
  await stubNotifications(guest.context, 'granted');
  const preferences = await guest.context.newPage();
  const { status } = await turnOnNotifications(preferences);
  await expect(status).toHaveText(switchCopy.on);
  await preferences.close();
  await prepareTurn(match, { turn: { seat: 'host', step: 'attack' } });

  await setTabVisibility(guest.page, 'hidden');
  await guest.context.setOffline(true);
  await button(host.page, defendCopy.combat.endTurn).click();
  await host.page.getByRole('alertdialog').getByRole('button', { name: defendCopy.combat.endTurn, exact: true }).click();
  await expect.poll(async () => (await readMatch(match.room)).turn?.memberId).toBe(match.memberIds.guest);

  await guest.context.setOffline(false);
  await expect.poll(() => shownNotifications(guest.page), { timeout: LIVE_UPDATE_TIMEOUT_MS }).toEqual([{
    title: alertCopy.notificationTitle,
    body: alertCopy.notificationBody.replace('{game}', messages.Catalog.games['defend-the-attack'].title),
  }]);
  const [marker] = alertCopy.tabTitle.split('{title}');
  await expect(guest.page).toHaveTitle(new RegExp(`^${marker}`, 'u'));

  await setTabVisibility(guest.page, 'visible');
  await expect(guest.page).not.toHaveTitle(new RegExp(`^${marker}`, 'u'));
  // The first round has no reinforcements, so the returning player starts by attacking.
  await expect(guest.page.getByText(defendCopy.combat.chooseOrigin, { exact: true })).toBeVisible();
});
