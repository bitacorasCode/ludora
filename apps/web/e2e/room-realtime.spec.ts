import messages from '../src/messages/es.json';
import {
  ageRoom,
  button,
  createRoom,
  expect,
  guestName,
  joinGuestThroughApi,
  joinRoom,
  memberCount,
  roomCopy,
  test,
} from './fixtures/rooms';

// Shorter than the 8 second lobby polling, so only the event stream can deliver the change in time.
const LIVE_UPDATE_TIMEOUT_MS = 5_000;
const POLL_UPDATE_TIMEOUT_MS = 15_000;
// A connection that survives the drop reports no error, so the 30 second backup poll catches up.
const NETWORK_RECOVERY_TIMEOUT_MS = 40_000;

test.use({ actionTimeout: 10_000, navigationTimeout: 15_000, trace: 'off', screenshot: 'off' });

async function selectDefendTheAttack(page: Parameters<typeof button>[0]) {
  const { DEFEND_THE_ATTACK_GAME_ID } = await import('@ludora/contracts/games');
  const { title } = messages.Catalog.games[DEFEND_THE_ATTACK_GAME_ID];
  await button(page, roomCopy.game.select.replace('{game}', title)).click();
}

test('updates every lobby at once when the host chooses the game and starts the match', async ({ players, request }) => {
  const host = await players.signedIn();
  const room = await createRoom(host);
  const { page } = await players.guest();
  await joinRoom(page, room, roomCopy.invite.continueAsGuest);
  await joinGuestThroughApi(request, room);
  await expect(memberCount(page, 3)).toBeVisible({ timeout: LIVE_UPDATE_TIMEOUT_MS });

  await selectDefendTheAttack(host.page);
  await expect(page.getByText(roomCopy.game.selected, { exact: true })).toBeVisible({ timeout: LIVE_UPDATE_TIMEOUT_MS });

  await button(host.page, roomCopy.match.start).click();
  await expect(page).toHaveURL(new RegExp(`${room.roomPath}/match/`, 'u'), { timeout: LIVE_UPDATE_TIMEOUT_MS });
});

test('catches up on changes missed while the network was down', async ({ players, request }) => {
  test.slow();
  const host = await players.signedIn();
  const room = await createRoom(host);
  const player = await players.guest();
  await joinRoom(player.page, room, roomCopy.invite.continueAsGuest);
  await joinGuestThroughApi(request, room);
  await expect(memberCount(player.page, 3)).toBeVisible({ timeout: LIVE_UPDATE_TIMEOUT_MS });

  await player.context.setOffline(true);
  await selectDefendTheAttack(host.page);
  await expect(host.page.getByText(roomCopy.game.selected, { exact: true })).toBeVisible();
  await expect(player.page.getByText(roomCopy.game.waiting, { exact: true })).toBeVisible();

  await player.context.setOffline(false);
  await expect(player.page.getByText(roomCopy.game.selected, { exact: true })).toBeVisible({ timeout: NETWORK_RECOVERY_TIMEOUT_MS });
});

test('keeps a player connected through heartbeats when a network blocks the event stream', async ({ players, request }) => {
  const { EVENT_STREAM_PATH } = await import('@ludora/contracts/events');
  const host = await players.signedIn();
  const room = await createRoom(host);
  const guest = await players.guest();
  await guest.context.route((url) => url.pathname === EVENT_STREAM_PATH, (route) => route.abort());

  const heartbeat = guest.page.waitForRequest((request) =>
    request.method() === 'POST' && new URL(request.url()).pathname === `/api/rooms/${room.roomId}/presence`);
  await guest.page.goto(room.invitationUrl);
  await button(guest.page, roomCopy.invite.continueAsGuest).click();
  await expect(guest.page).toHaveURL(room.roomPath);
  await heartbeat;

  await ageRoom('disconnect-guest', room, 1);
  await host.page.reload();
  const guestRow = host.page.getByRole('listitem').filter({ has: guestName(host.page, 1) });
  await expect(guestRow).toContainText(roomCopy.members.offline);

  // Returning to the tab sends a heartbeat at once, and the API announces the reconnection.
  await guest.page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(guestRow).not.toContainText(roomCopy.members.offline, { timeout: LIVE_UPDATE_TIMEOUT_MS });

  // Without the stream, the guest's lobby still follows the room by polling.
  await joinGuestThroughApi(request, room);
  await expect(memberCount(guest.page, 3)).toBeVisible({ timeout: POLL_UPDATE_TIMEOUT_MS });
});
