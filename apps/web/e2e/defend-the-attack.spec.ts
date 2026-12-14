import { randomUUID } from 'node:crypto';

import type { DefendTheAttackMovePath } from '@ludora/contracts/games/defend-the-attack';
import type { BrowserContext, Page, Response } from '@playwright/test';

import { APP_ROUTES, getRoomInvitationPath, getRoomMatchPath } from '../src/config/routes';
import type { RoomDetails } from '../src/features/rooms/schema';
import messages from '../src/messages/es.json';
import { E2E_WEB_URL } from './config';
import { API_URL, expect, SESSION_COOKIE, test } from './fixtures/auth';

const copy = messages.DefendTheAttack;
const rooms = messages.Rooms;
const guestCookie = 'ludora_room_guest';
const MAX_OPENING_ROUNDS = 10;

type Player = { memberId: string; page?: Page } & ({ accessToken: string } | { guestCredential: string });

async function readCookie(context: BrowserContext, name: string) {
  const cookie = (await context.cookies()).find((entry) => entry.name === name);
  if (!cookie) throw new Error(`Expected the ${name} cookie.`);
  return cookie.value;
}

function button(page: Page, name: string) {
  return page.getByRole('button', { name, exact: true });
}

test.use({
  locale: 'es-CL', reducedMotion: 'reduce', actionTimeout: 10_000, navigationTimeout: 15_000,
  trace: 'off', screenshot: 'off',
});

test('starts a private match, synchronizes the opening, and confirms initial reinforcements', async ({
  page, context, browser, baseURL, request,
}) => {
  test.setTimeout(90_000);
  const { EVENT_STREAM_PATH } = await import('@ludora/contracts/events');
  const { DEFEND_THE_ATTACK_GAME_ID, getGuestMovePath } = await import('@ludora/contracts/games');
  const { DEFEND_THE_ATTACK_MATCH_PHASE, DEFEND_THE_ATTACK_MOVE_PATH } = await import('@ludora/contracts/games/defend-the-attack');

  await page.goto(`/es${APP_ROUTES.games}`);
  await button(page, rooms.create.action).click();
  await expect(page).toHaveURL(/\/es\/rooms\/[^/]+$/u);
  const roomPath = new URL(page.url()).pathname.replace(/^\/es/u, '');
  const roomUrl = `${API_URL}${roomPath}`;
  const roomId = roomPath.slice(APP_ROUTES.rooms.length + 1);
  const accessToken = await readCookie(context, SESSION_COOKIE);
  const hostHeaders = { Authorization: `Bearer ${accessToken}` };

  async function readRoom(guestCredential?: string) {
    const response = guestCredential
      ? await request.post(`${roomUrl}/guest-access`, { data: { guestCredential } })
      : await request.get(roomUrl, { headers: hostHeaders });
    expect(response.status()).toBe(200);
    return await response.json() as RoomDetails;
  }

  const hostRoom = await readRoom();
  if (!hostRoom.inviteCode) throw new Error('Expected a host invitation.');
  const inviteCode = hostRoom.inviteCode;
  const guestContext = await browser.newContext({
    baseURL, locale: 'es-CL', reducedMotion: 'reduce', storageState: { cookies: [], origins: [] },
  });
  const guestPage = await guestContext.newPage();
  guestPage.setDefaultTimeout(10_000);
  guestPage.setDefaultNavigationTimeout(15_000);
  try {
    const guestCredential = await test.step('Join from the invitation in a separate guest context', async () => {
      await guestPage.goto(`/es${getRoomInvitationPath(inviteCode)}`);
      const join = button(guestPage, rooms.invite.continueAsGuest);
      await expect(join).toBeVisible();
      await expect(async () => {
        // The invitation form can submit a native navigation before React hydrates it.
        if (await join.isVisible()) await join.click({ timeout: 2_000 });
        await expect(guestPage).toHaveURL(`/es${roomPath}`, { timeout: 2_000 });
      }).toPass({ timeout: 15_000 });
      await expect(guestPage.getByText(rooms.members.guestAlias.replace('{number}', '1'), { exact: true })).toBeVisible();
      return readCookie(guestContext, guestCookie);
    });
    const guestRoom = await readRoom(guestCredential);

    // The game needs three seats. The third player uses the same guest API without a third browser context.
    const thirdCredential = randomUUID();
    const joined = await request.post(`${API_URL}/rooms/join/guest`, { data: { guestCredential: thirdCredential, inviteCode } });
    expect(joined.status()).toBe(200);
    expect(await joined.json()).toEqual({ id: roomId });
    const thirdRoom = await readRoom(thirdCredential);
    const players: Player[] = [
      { memberId: hostRoom.viewer.memberId, page, accessToken },
      { memberId: guestRoom.viewer.memberId, page: guestPage, guestCredential },
      { memberId: thirdRoom.viewer.memberId, guestCredential: thirdCredential },
    ];

    await test.step('Select the game and connect both players to the event stream', async () => {
      await page.bringToFront();
      const { title } = messages.Catalog.games[DEFEND_THE_ATTACK_GAME_ID];
      const select = button(page, rooms.game.select.replace('{game}', title));
      await expect(select).toBeEnabled({ timeout: 15_000 });
      await select.click();

      function isEventStream(response: Response) {
        return new URL(response.url()).pathname === EVENT_STREAM_PATH && response.ok();
      }

      const [hostStream, guestStream] = await Promise.all([
        page.waitForResponse(isEventStream, { timeout: 30_000 }),
        guestPage.waitForResponse(isEventStream, { timeout: 30_000 }),
        (async () => {
          await button(page, rooms.match.start).click({ timeout: 10_000 });
          await guestPage.bringToFront();
        })(),
      ]);
      expect(hostStream.headers()['access-control-allow-origin']).toBe(E2E_WEB_URL);
      expect(guestStream.headers()['access-control-allow-origin']).toBe(E2E_WEB_URL);
    });
    const health = await request.get(`${API_URL}/health`, { headers: { Origin: E2E_WEB_URL } });
    expect(health.headers()['access-control-allow-origin']).toBeUndefined();

    const startedRoom = await readRoom();
    const { activeMatchId: matchId } = startedRoom;
    if (!matchId) throw new Error('Expected an active match.');
    const matchPath = `/es${getRoomMatchPath(roomId, matchId)}`;
    await expect(page).toHaveURL(matchPath);
    await expect(guestPage).toHaveURL(matchPath);

    async function readMatch() {
      const { match } = await readRoom();
      if (match?.gameId !== DEFEND_THE_ATTACK_GAME_ID) throw new Error('Expected a Defend The Attack match.');
      return match.state;
    }

    async function playMove(player: Player, move: DefendTheAttackMovePath, data: Record<string, unknown>) {
      const isGuest = 'guestCredential' in player;
      const path = isGuest ? getGuestMovePath(move) : move;
      const response = await request.post(`${roomUrl}/match/${DEFEND_THE_ATTACK_GAME_ID}/${path}`, {
        headers: isGuest ? undefined : { Authorization: `Bearer ${player.accessToken}` },
        data: { ...data, matchId, memberId: player.memberId, ...(isGuest && { guestCredential: player.guestCredential }) },
      });
      expect(response.status()).toBe(200);
    }

    await button(page, copy.opening.colors.teal).click();
    const reservedColor = copy.opening.colorTaken.replace('{color}', copy.opening.colors.teal);
    await expect(button(guestPage, reservedColor)).toBeDisabled();
    await button(guestPage, copy.opening.colors.gold).click();
    await expect(button(guestPage, copy.opening.colors.gold)).toHaveCount(0);
    await playMove(players[2], DEFEND_THE_ATTACK_MOVE_PATH.chooseColor, { color: 'violet' });

    for (const participant of [page, guestPage]) {
      const mission = participant.getByRole('dialog', { name: copy.missions.title, exact: true });
      await expect(mission.getByText(copy.missions.currentObjective)).toBeVisible();
      await participant.keyboard.press('Escape');
      await expect(mission).toBeHidden();
      const roll = button(participant, copy.opening.roll);
      await roll.click();
      await expect(roll).toHaveCount(0);
    }

    let state = await readMatch();
    // Real dice may tie. Only eligible players without a roll in the current round use the API.
    for (let attempt = 0; attempt < MAX_OPENING_ROUNDS && state.phase === DEFEND_THE_ATTACK_MATCH_PHASE.openingRoll; attempt += 1) {
      const { round, eligibleMemberIds, rolls } = state.openingRoll;
      const waiting = players.filter(({ memberId }) =>
        eligibleMemberIds.includes(memberId) && !rolls.some((roll) => roll.memberId === memberId && roll.round === round));
      for (const player of waiting) await playMove(player, DEFEND_THE_ATTACK_MOVE_PATH.rollOpeningDie, { round });
      state = await readMatch();
    }
    expect(state.phase).toBe(DEFEND_THE_ATTACK_MATCH_PHASE.initialPlacement);

    for (let placed = 0; placed < players.length; placed += 1) {
      const { revision, turn, reinforcements } = state;
      const active = players.find(({ memberId }) => memberId === turn?.memberId);
      const owned = state.territories.find(({ memberId }) => memberId === active?.memberId);
      if (!active || !owned || !reinforcements) throw new Error('Expected a player with initial reinforcements.');
      if (active.page) {
        const confirm = button(active.page, copy.reinforcements.confirm);
        const territory = button(active.page, copy.territories[owned.territoryId].replaceAll('\n', ' '));
        await expect(confirm).toBeDisabled();
        for (let count = 0; count < reinforcements.total; count += 1) await territory.press('Enter');
        await expect(confirm).toBeEnabled();
        await confirm.click();
        await expect.poll(async () => (await readMatch()).revision).toBeGreaterThan(revision);
      } else {
        await playMove(active, DEFEND_THE_ATTACK_MOVE_PATH.placeReinforcements, {
          expectedRevision: revision, placements: [{ territoryId: owned.territoryId, armies: reinforcements.total }],
        });
      }
      state = await readMatch();
      expect(state.territories.find(({ territoryId }) => territoryId === owned.territoryId)).toMatchObject({
        armies: owned.armies + reinforcements.total,
      });
    }

    expect(state.phase).toBe(DEFEND_THE_ATTACK_MATCH_PHASE.turns);
  } finally {
    await guestContext.close();
  }
});
