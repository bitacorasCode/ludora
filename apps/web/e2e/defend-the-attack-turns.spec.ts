import type { DefendTheAttackTerritoryId } from '@ludora/contracts/games/defend-the-attack';
import type { Page } from '@playwright/test';

import {
  defendCopy,
  prepareTurn,
  readMatch,
  startMatch,
  territoryButton,
  territoryName,
} from './fixtures/defend-the-attack';
import { button, expect, test } from './fixtures/rooms';

const combat = defendCopy.combat;
const controls = defendCopy.controls;
// Each attack is a coin flip with real dice; this many attempts at three dice against one cannot all fail in practice.
const MAX_ATTACKS_FOR_CONQUEST = 15;

test.describe.configure({ timeout: 90_000 });
test.use({ actionTimeout: 10_000, navigationTimeout: 15_000, trace: 'off', screenshot: 'off' });

async function attack(page: Page, from: DefendTheAttackTerritoryId, to: DefendTheAttackTerritoryId) {
  const origin = territoryButton(page, from);
  if (await origin.getAttribute('aria-pressed') !== 'true') await origin.press('Enter');
  await territoryButton(page, to).press('Enter');
  const dialog = page.getByRole('dialog', { name: combat.confirmTitle });
  await dialog.getByRole('button', { name: combat.confirm, exact: true }).click();
  await expect(dialog).toBeHidden();
}

test('zooms, pans, and selects territories on the board', async ({ players, request }) => {
  const { getTerritoryNeighbors } = await import('@ludora/contracts/games/defend-the-attack');
  const match = await startMatch(players, request);
  await prepareTurn(match, { turn: { seat: 'guest', step: 'attack' } });
  const { page } = match.host;
  const viewport = page.getByRole('region', { name: defendCopy.label });
  const map = viewport.getByRole('group', { name: defendCopy.label });
  const fittedWidth = (await map.boundingBox())!.width;

  await expect(button(page, controls.zoomOut)).toBeDisabled();
  await button(page, controls.zoomIn).click();
  await button(page, controls.zoomIn).click();
  await expect.poll(async () => (await map.boundingBox())!.width).toBeGreaterThan(fittedWidth);

  const box = (await viewport.boundingBox())!;
  const scrollBefore = await viewport.evaluate((element) => [element.scrollLeft, element.scrollTop]);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 - 120, box.y + box.height / 2 - 60, { steps: 6 });
  await page.mouse.up();
  await expect.poll(() => viewport.evaluate((element) => [element.scrollLeft, element.scrollTop])).not.toEqual(scrollBefore);
  // Releasing a drag over a territory must not select it.
  await expect(viewport.locator('[aria-pressed="true"]')).toHaveCount(0);

  await button(page, controls.reset).click();
  await expect(button(page, controls.zoomOut)).toBeDisabled();
  await expect.poll(async () => Math.round((await map.boundingBox())!.width)).toBe(Math.round(fittedWidth));

  const argentina = territoryButton(page, 'argentina');
  await argentina.press('Enter');
  await expect(argentina).toHaveAttribute('aria-pressed', 'true');
  const neighbors = [...getTerritoryNeighbors('argentina')].map(territoryName).join(', ');
  await expect(page.getByRole('status').filter({
    hasText: defendCopy.selection.replace('{territory}', territoryName('argentina')).replace('{neighbors}', neighbors),
  })).toBeAttached();
  await argentina.press('Escape');
  await expect(argentina).toHaveAttribute('aria-pressed', 'false');
});

test('keeps continent bonuses in their continent and undoes reinforcements', async ({ players, request }) => {
  const match = await startMatch(players, request);
  const prepared = await prepareTurn(match, { turn: { seat: 'host', step: 'reinforcements' }, territories: { mexico: ['host', 1] } });
  const { page } = match.host;
  const allocation = prepared.reinforcements!;
  const [{ armies: freeArmies }, continentBonus] = allocation.sources;
  const confirm = button(page, defendCopy.reinforcements.confirm);
  const mexico = territoryButton(page, 'mexico');
  const argentina = territoryButton(page, 'argentina');

  for (let count = 0; count < freeArmies; count += 1) await mexico.press('Enter');
  const restricted = defendCopy.reinforcements.remainingRestricted
    .replace('{remaining}', String(continentBonus.armies)).replace('{total}', String(allocation.total));
  await expect(page.getByText(restricted, { exact: true })).toBeVisible();
  await mexico.press('Enter');
  await expect(page.getByText(restricted, { exact: true })).toBeVisible();

  for (let count = 0; count < continentBonus.armies; count += 1) await argentina.press('Enter');
  await expect(confirm).toBeEnabled();
  await argentina.press('Shift+Enter');
  await expect(confirm).toBeDisabled();
  await argentina.press('Enter');
  await button(page, defendCopy.undo).click();
  await expect(confirm).toBeDisabled();
  await argentina.press('Enter');
  await confirm.click();

  await expect.poll(async () => (await readMatch(match.room)).turn?.step).toBe('attack');
  const { territories } = await readMatch(match.room);
  expect(territories.find(({ territoryId }) => territoryId === 'mexico')?.armies).toBe(1 + freeArmies);
  expect(territories.find(({ territoryId }) => territoryId === 'argentina')?.armies).toBe(1 + continentBonus.armies);
});

test('attacks a neighbor and reveals the result to both players', async ({ players, request }) => {
  const match = await startMatch(players, request);
  await prepareTurn(match, {
    turn: { seat: 'host', step: 'attack' },
    territories: { 'peru-colombia-venezuela': ['host', 10], mexico: ['guest', 1] },
  });
  const hostName = match.host.account.nickname;

  await attack(match.host.page, 'peru-colombia-venezuela', 'mexico');

  // Both players watch the dice roll on their board, and the attacker can review it afterwards.
  for (const { page } of [match.host, match.guest]) {
    await expect(page.getByRole('group', { name: combat.resultTitle }).getByRole('status'))
      .toContainText(`${combat.diceLabel.replace('{role}', combat.defender)}:`);
  }
  await button(match.host.page, combat.lastAttack).click();
  await expect(match.host.page.getByRole('region', { name: combat.resultTitle })).toContainText(
    combat.attackSummary.replace('{name}', hostName).replace('{territory}', territoryName('mexico')),
  );
  const { lastAttack, territories } = await readMatch(match.room);
  expect(lastAttack).toMatchObject({ fromTerritoryId: 'peru-colombia-venezuela', toTerritoryId: 'mexico' });
  expect(lastAttack!.attacker.dice).toHaveLength(3);
  expect(lastAttack!.defender.dice).toHaveLength(1);
  expect(lastAttack!.attacker.losses + lastAttack!.defender.losses).toBe(1);
  const origin = territories.find(({ territoryId }) => territoryId === 'peru-colombia-venezuela')!;
  expect(origin.armies).toBe(10 - lastAttack!.attacker.losses - (lastAttack!.conquered ? 1 : 0));
});

test('exchanges three cards for more reinforcements', async ({ players, request }) => {
  const { CARD_EXCHANGE_REWARDS } = await import('@ludora/contracts/games/defend-the-attack');
  const match = await startMatch(players, request);
  const hand = ['argentina', 'brazil-paraguay', 'chile-bolivia'] as const;
  const prepared = await prepareTurn(match, {
    turn: { seat: 'host', step: 'reinforcements' },
    hands: { host: [...hand] },
  });
  const { page } = match.host;
  const reward = CARD_EXCHANGE_REWARDS[0];

  await button(page, defendCopy.cards.handCount.replace('{count}', String(hand.length))).click();
  const dialog = page.getByRole('dialog', { name: defendCopy.cards.title });
  for (const card of hand) await dialog.getByRole('button', { name: new RegExp(`^${territoryName(card)},`, 'u') }).click();
  await expect(dialog.getByText(defendCopy.cardExchange.reward.replace('{armies}', String(reward)))).toBeVisible();
  await dialog.getByRole('button', { name: defendCopy.cardExchange.confirm, exact: true }).click();

  await expect.poll(async () => (await readMatch(match.room)).players.find(({ memberId }) => memberId === match.memberIds.host)?.exchangeCount)
    .toBe(1);
  const exchanged = await readMatch(match.room);
  expect(exchanged.cards.hands[match.memberIds.host]).toEqual([]);
  expect(exchanged.reinforcements?.total).toBe(prepared.reinforcements!.total + reward);
  expect(exchanged.lastExchange?.territoryBonuses.map(({ territoryId }) => territoryId).toSorted()).toEqual([...hand].toSorted());
});

test('moves armies along connected territories and ends the turn', async ({ players, request }) => {
  const match = await startMatch(players, request);
  await prepareTurn(match, { turn: { seat: 'host', step: 'attack' }, territories: { 'peru-colombia-venezuela': ['host', 5] } });
  const { page } = match.host;
  const origin = territoryButton(page, 'peru-colombia-venezuela');
  const destination = territoryButton(page, 'argentina');

  await button(page, combat.movementStart).click();
  await page.getByRole('alertdialog').getByRole('button', { name: combat.movementStart, exact: true }).click();
  await origin.press('Enter');
  await destination.press('Enter');
  await destination.press('Enter');
  await button(page, defendCopy.undo).click();
  await destination.press('Enter');
  await expect(page.getByRole('status').filter({ hasText: combat.movementPath.split('{path}')[0] })).toBeAttached();
  await button(page, combat.endTurn).click();

  await expect.poll(async () => (await readMatch(match.room)).turn?.memberId).toBe(match.memberIds.guest);
  const { territories } = await readMatch(match.room);
  expect(territories.find(({ territoryId }) => territoryId === 'peru-colombia-venezuela')?.armies).toBe(3);
  expect(territories.find(({ territoryId }) => territoryId === 'argentina')?.armies).toBe(3);
});

test('declares the winner once the mission is complete', async ({ players, request }) => {
  const { DEFEND_THE_ATTACK_CONTINENTS } = await import('@ludora/contracts/games/defend-the-attack');
  const match = await startMatch(players, request);
  const handedToGuest = [...DEFEND_THE_ATTACK_CONTINENTS.asia, ...DEFEND_THE_ATTACK_CONTINENTS.oceania]
    .map((territoryId) => [territoryId, ['guest', 1]] as const);
  await prepareTurn(match, {
    turn: { seat: 'host', step: 'attack' },
    territories: { ...Object.fromEntries(handedToGuest), 'chile-bolivia': ['host', 40], 'new-zealand': ['third', 1] },
    missions: { host: { kind: 'elimination', targetMemberId: match.memberIds.third, targetColor: 'gold', fallbackTerritoryCount: 30 } },
  });
  const { page } = match.host;
  const outcome = page.getByText(defendCopy.victory.youWon, { exact: true });

  for (let attempt = 0; attempt < MAX_ATTACKS_FOR_CONQUEST && !await outcome.isVisible(); attempt += 1) {
    await attack(page, 'chile-bolivia', 'new-zealand');
    await expect.poll(async () => (await readMatch(match.room)).lastAttack?.revision).toBeDefined();
  }

  await expect(outcome).toBeVisible();
  await expect(match.guest.page.getByText(
    defendCopy.victory.otherWon.replace('{name}', match.host.account.nickname), { exact: true },
  )).toBeVisible();
  expect((await readMatch(match.room)).winner).toMatchObject({ memberId: match.memberIds.host, kind: 'mission' });
});

test('plays an attack from the territory list without the map', async ({ players, request }) => {
  const match = await startMatch(players, request);
  await prepareTurn(match, {
    turn: { seat: 'host', step: 'attack' },
    territories: { 'peru-colombia-venezuela': ['host', 10], mexico: ['guest', 1] },
  });
  const { page } = match.host;
  const view = defendCopy.territoryView;
  const hostName = match.host.account.nickname;

  // The list view link only appears for keyboard and screen reader users.
  await button(page, view.showList).press('Enter');
  const list = page.getByRole('region', { name: view.showList });
  await expect(list.getByRole('combobox', { name: view.title, exact: true })).toBeFocused();
  await list.getByRole('textbox', { name: view.search, exact: true }).fill('peru');
  const [details] = view.territoryDetails.split(', {armies}');
  await expect(list.getByRole('status')).toContainText(
    details.replace('{name}', territoryName('peru-colombia-venezuela')).replace('{owner}', hostName),
  );

  await list.getByRole('button', { name: view.useOrigin.replace('{name}', territoryName('peru-colombia-venezuela')) }).click();
  const destination = list.getByRole('combobox', { name: view.destination, exact: true });
  await expect(destination).toBeFocused();
  await destination.selectOption('mexico');
  await list.getByRole('button', { name: view.reviewAttack, exact: true }).click();
  await page.getByRole('dialog', { name: combat.confirmTitle }).getByRole('button', { name: combat.confirm, exact: true }).click();

  await expect(page.getByRole('group', { name: combat.resultTitle }).getByRole('status'))
    .toContainText(combat.diceLabel.replace('{role}', combat.attacker));
  expect((await readMatch(match.room)).lastAttack).toMatchObject({ fromTerritoryId: 'peru-colombia-venezuela', toTerritoryId: 'mexico' });
});
