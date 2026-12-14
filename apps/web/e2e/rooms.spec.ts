import { randomUUID } from 'node:crypto';

import { APP_ROUTES, getRoomInvitationPath } from '../src/config/routes';
import messages from '../src/messages/es.json';
import {
  ageRoom,
  button,
  confirmDialog,
  copyInvitation,
  createRoom,
  expect,
  guestName,
  joinFromInvitation,
  joinGuestThroughApi,
  joinRoom,
  memberCount,
  roomCopy,
  test,
} from './fixtures/rooms';

const ROOM_CAPACITY = 6;

test.use({ actionTimeout: 10_000, navigationTimeout: 15_000, trace: 'off', screenshot: 'off' });

test('joins with an account and keeps the seat after reloading', async ({ players }) => {
  const host = await players.signedIn();
  const player = await players.signedIn();
  const room = await createRoom(host);

  await joinRoom(player.page, room, roomCopy.invite.join);

  await expect(host.page.getByText(player.account.nickname, { exact: true })).toBeVisible();
  await player.page.reload();
  await expect(player.page).toHaveURL(room.roomPath);
  await expect(memberCount(player.page, 2)).toBeVisible();
  await expect(player.page.getByText(host.account.nickname, { exact: true })).toBeVisible();
});

test('explains invitations that never existed or no longer work', async ({ players }) => {
  const { page } = await players.guest();

  await page.goto('/es/rooms/invite/not-an-invitation');
  await expect(page.getByRole('heading', { name: messages.NotFound.title })).toBeVisible();

  await joinFromInvitation(page, `/es${getRoomInvitationPath(randomUUID())}`, roomCopy.invite.continueAsGuest);
  await expect(page.getByText(roomCopy.errors.ROOM_INVITATION_INVALID, { exact: true })).toBeVisible();
  await expect(button(page, roomCopy.invite.continueAsGuest)).toHaveCount(0);
});

test('tells a guest when the room is full', async ({ players, request }) => {
  const room = await createRoom(await players.signedIn());
  for (let seat = 1; seat < ROOM_CAPACITY; seat += 1) await joinGuestThroughApi(request, room);
  const { page } = await players.guest();

  await joinFromInvitation(page, room.invitationUrl, roomCopy.invite.continueAsGuest);

  await expect(page.getByText(roomCopy.errors.ROOM_FULL, { exact: true })).toBeVisible();
  await expect(page).toHaveURL(room.invitationUrl);
});

test('replaces the invitation when the host regenerates it', async ({ players }) => {
  const host = await players.signedIn();
  const room = await createRoom(host);

  await confirmDialog(host.page, button(host.page, roomCopy.invite.regenerate.action), roomCopy.invite.regenerate.action);
  await expect(host.page.getByText(roomCopy.invite.regenerate.success, { exact: true })).toBeVisible();
  const newInvitationUrl = await copyInvitation(host.page);
  expect(newInvitationUrl).not.toBe(room.invitationUrl);

  const { page } = await players.guest();
  await joinFromInvitation(page, room.invitationUrl, roomCopy.invite.continueAsGuest);
  await expect(page.getByText(roomCopy.errors.ROOM_INVITATION_INVALID, { exact: true })).toBeVisible();
  await joinRoom(page, { ...room, invitationUrl: newInvitationUrl }, roomCopy.invite.continueAsGuest);
});

test('frees the seat of a player who leaves', async ({ players }) => {
  const host = await players.signedIn();
  const room = await createRoom(host);
  const { page } = await players.guest();
  await joinRoom(page, room, roomCopy.invite.continueAsGuest);
  await expect(memberCount(host.page, 2)).toBeVisible();

  await confirmDialog(page, button(page, roomCopy.leave.action), roomCopy.leave.action);

  await expect(page).toHaveURL(`/es${APP_ROUTES.games}`);
  await expect(memberCount(host.page, 1)).toBeVisible();
  await expect(guestName(host.page, 1)).toHaveCount(0);
});

test('hands the room to another signed-in player', async ({ players }) => {
  const host = await players.signedIn();
  const player = await players.signedIn();
  const room = await createRoom(host);
  await joinRoom(player.page, room, roomCopy.invite.join);
  await expect(button(player.page, roomCopy.invite.copy)).toHaveCount(0);

  await button(host.page, roomCopy.transfer.action).click();
  const dialog = host.page.getByRole('dialog', { name: roomCopy.transfer.action });
  await dialog.getByRole('combobox', { name: roomCopy.transfer.player }).click();
  await host.page.getByRole('option', { name: player.account.nickname, exact: true }).click();
  await dialog.getByRole('button', { name: roomCopy.transfer.action, exact: true }).click();

  await expect(dialog).toBeHidden();
  await expect(button(host.page, roomCopy.invite.copy)).toHaveCount(0);
  await expect(button(player.page, roomCopy.invite.copy)).toBeVisible();
  await expect(button(player.page, roomCopy.kick.actionForPlayer.replace('{name}', host.account.nickname))).toBeVisible();
});

test('removes a guest who cannot return with the same session', async ({ players }) => {
  const host = await players.signedIn();
  const room = await createRoom(host);
  const { page } = await players.guest();
  await joinRoom(page, room, roomCopy.invite.continueAsGuest);
  const guest = roomCopy.members.guestAlias.replace('{number}', '1');

  await confirmDialog(host.page, button(host.page, roomCopy.kick.actionForPlayer.replace('{name}', guest)), roomCopy.kick.action);

  await expect(page.getByText(roomCopy.errors.ROOM_PLAYER_REMOVED, { exact: true })).toBeVisible();
  await expect(page).toHaveURL(`/es${APP_ROUTES.games}`);
  await expect(memberCount(host.page, 1)).toBeVisible();
  await joinFromInvitation(page, room.invitationUrl, roomCopy.invite.continueAsGuest);
  await expect(page.getByText(roomCopy.errors.ROOM_PLAYER_REMOVED, { exact: true })).toBeVisible();
  await expect(page).toHaveURL(room.invitationUrl);
});

test('shows a disconnected guest and frees the seat after the grace period', async ({ players }) => {
  const host = await players.signedIn();
  const room = await createRoom(host);
  const guest = await players.guest();
  await joinRoom(guest.page, room, roomCopy.invite.continueAsGuest);
  await expect(memberCount(host.page, 2)).toBeVisible();
  await guest.context.close();

  await ageRoom('disconnect-guest', room, 1);
  await host.page.reload();
  await expect(host.page.getByRole('listitem').filter({ has: guestName(host.page, 1) }))
    .toContainText(roomCopy.members.offline);

  // The host's next presence record, sent when the stream reopens, releases the absent guest.
  await ageRoom('abandon-guest', room, 1);
  await host.page.reload();
  await expect(memberCount(host.page, 1)).toBeVisible();
  await expect(guestName(host.page, 1)).toHaveCount(0);
});

test('closes a room after every player has been away for a while', async ({ players }) => {
  const host = await players.signedIn();
  const room = await createRoom(host);
  await host.page.goto(`/es${APP_ROUTES.games}`);

  await ageRoom('expire-room', room);
  await host.page.goto(room.roomPath);

  await expect(host.page.getByRole('heading', { name: roomCopy.closure.inactiveRoom.title })).toBeVisible();
  await expect(host.page.getByText(roomCopy.closure.inactiveRoom.description, { exact: true })).toBeVisible();
});
