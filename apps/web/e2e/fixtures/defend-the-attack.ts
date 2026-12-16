import type {
  BoardTerritory,
  DefendTheAttackColor,
  DefendTheAttackContinentId,
  DefendTheAttackMission,
  DefendTheAttackSharedState,
  DefendTheAttackTerritoryId,
  DefendTheAttackTurnStep,
  TerritoryDeckCardId,
} from '@ludora/contracts/games/defend-the-attack';
import type { APIRequestContext, Page } from '@playwright/test';

import messages from '../../src/messages/es.json';
import { runApiFixture } from './auth';
import {
  button,
  createRoom,
  expect,
  type HostedRoom,
  joinGuestThroughApi,
  joinRoom,
  type Players,
  roomCopy,
  type RoomPlayer,
  type SignedInPlayer,
  watchEventStream,
} from './rooms';

export const defendCopy = messages.DefendTheAttack;

/** The complete state the API stores, with every hand and mission. */
export type StoredMatchState = DefendTheAttackSharedState & {
  cards: { stock: TerritoryDeckCardId[]; hands: Record<string, TerritoryDeckCardId[]> };
  missions: Record<string, DefendTheAttackMission>;
};

/** The signed-in host and the guest drive browsers; the third player only fills the seat the game requires. */
export type Seat = 'host' | 'guest' | 'third';

export type StartedMatch = {
  room: HostedRoom;
  host: SignedInPlayer;
  guest: RoomPlayer;
  memberIds: Record<Seat, string>;
  started: StoredMatchState;
};

export type TurnSetup = {
  turn: { seat: Seat; step: DefendTheAttackTurnStep; conqueredThisTurn?: boolean };
  /** Owners and armies that differ from the default board. */
  territories?: Partial<Record<DefendTheAttackTerritoryId, [Seat, number]>>;
  hands?: Partial<Record<Seat, TerritoryDeckCardId[]>>;
  missions?: Partial<Record<Seat, DefendTheAttackMission>>;
};

// Seating order, so the guest plays right after the host.
const SEATS: readonly Seat[] = ['host', 'guest', 'third'];
const SEAT_COLORS: Record<Seat, DefendTheAttackColor> = { host: 'teal', guest: 'raspberry', third: 'gold' };
// The host holds South America and the third player Asia and Oceania; the guest holds the rest.
const DEFAULT_CONTINENT_OWNERS: Partial<Record<DefendTheAttackContinentId, Seat>> = {
  'south-america': 'host',
  asia: 'third',
  oceania: 'third',
};
// More territories than anyone holds, so no mission ends a match by accident.
const UNREACHABLE_MISSION: DefendTheAttackMission = { kind: 'territories', count: 30, minimumArmies: 2 };

/** Territories have islands and odd shapes, so tests activate them with Enter instead of clicking their center. */
export function territoryButton(page: Page, territoryId: DefendTheAttackTerritoryId) {
  return button(page, defendCopy.territories[territoryId].replaceAll('\n', ' '));
}

export function territoryName(territoryId: DefendTheAttackTerritoryId) {
  return defendCopy.territories[territoryId].replaceAll('\n', ' ');
}

export async function readMatch(room: HostedRoom) {
  return JSON.parse(await runApiFixture('room-fixture.mjs', 'read-match', {
    roomId: room.roomId, hostEmail: room.hostEmail,
  })) as StoredMatchState;
}

/** Seats the host, a guest browser, and a guest through the API, then starts Defend The Attack. */
export async function startMatch(players: Players, request: APIRequestContext): Promise<StartedMatch> {
  const { DEFEND_THE_ATTACK_GAME_ID } = await import('@ludora/contracts/games');
  const host = await players.signedIn();
  const room = await createRoom(host);
  const guest = await players.guest();
  await joinRoom(guest.page, room, roomCopy.invite.continueAsGuest);
  await joinGuestThroughApi(request, room);

  const { title } = messages.Catalog.games[DEFEND_THE_ATTACK_GAME_ID];
  await button(host.page, roomCopy.game.select.replace('{game}', title)).click();
  await button(host.page, roomCopy.match.start).click();
  const matchUrl = new RegExp(`${room.roomPath}/match/`, 'u');
  await expect(host.page).toHaveURL(matchUrl);
  await expect(guest.page).toHaveURL(matchUrl);

  const started = await readMatch(room);
  const memberIds = Object.fromEntries(started.players.map((player) => [
    player.name === host.account.nickname ? 'host' : player.guestNumber === 1 ? 'guest' : 'third',
    player.memberId,
  ])) as Record<Seat, string>;
  return { room, host, guest, memberIds, started };
}

/**
 * Replaces the started match with a turn in progress, then reloads both browsers and waits
 * for their event streams, so the scenario skips the colors, opening roll, and initial placement.
 */
export async function prepareTurn(match: StartedMatch, setup: TurnSetup) {
  const { DEFEND_THE_ATTACK_CONTINENTS, DEFEND_THE_ATTACK_TERRITORY_IDS, TERRITORY_DECK_CARD_IDS, getReinforcementAllocation } =
    await import('@ludora/contracts/games/defend-the-attack');
  const { memberIds, started } = match;
  const continentOf = (territoryId: DefendTheAttackTerritoryId) => (Object.keys(DEFEND_THE_ATTACK_CONTINENTS) as DefendTheAttackContinentId[])
    .find((continent) => DEFEND_THE_ATTACK_CONTINENTS[continent].some((candidate) => candidate === territoryId))!;

  const territories: BoardTerritory[] = DEFEND_THE_ATTACK_TERRITORY_IDS.map((territoryId) => {
    const [seat, armies] = setup.territories?.[territoryId] ?? [DEFAULT_CONTINENT_OWNERS[continentOf(territoryId)] ?? 'guest', 1];
    return { territoryId, memberId: memberIds[seat], armies };
  });
  const hands = Object.fromEntries(Object.entries(setup.hands ?? {}).map(([seat, cards]) => [memberIds[seat as Seat], cards]));
  const dealt = new Set(Object.values(hands).flat());
  const turnMemberId = memberIds[setup.turn.seat];

  const state: StoredMatchState = {
    ...started,
    phase: 'turns',
    revision: started.revision + 1,
    players: SEATS.map((seat) => ({
      ...started.players.find(({ memberId }) => memberId === memberIds[seat])!, color: SEAT_COLORS[seat], exchangeCount: 0,
    })),
    firstPlayerId: memberIds.host,
    turn: { memberId: turnMemberId, step: setup.turn.step, round: 1, conqueredThisTurn: setup.turn.conqueredThisTurn ?? false },
    reinforcements: setup.turn.step === 'reinforcements'
      ? getReinforcementAllocation(territories, turnMemberId, { includeContinentBonuses: true })
      : null,
    territories,
    lastAttack: null,
    lastExchange: null,
    winner: null,
    cards: { stock: TERRITORY_DECK_CARD_IDS.filter((card) => !dealt.has(card)), hands },
    missions: Object.fromEntries(SEATS.map((seat) => [
      memberIds[seat], setup.missions?.[seat] ?? UNREACHABLE_MISSION,
    ])),
  };
  await runApiFixture('room-fixture.mjs', 'write-match', { roomId: match.room.roomId, hostEmail: match.room.hostEmail, state });

  await Promise.all([match.host.page, match.guest.page].map(async (page) => {
    const streamOpened = watchEventStream(page);
    await page.reload();
    await streamOpened;
  }));
  return state;
}
