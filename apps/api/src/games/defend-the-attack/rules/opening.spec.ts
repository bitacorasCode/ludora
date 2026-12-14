import {
    DEFEND_THE_ATTACK_ERROR_CODES,
    DEFEND_THE_ATTACK_MATCH_PHASE,
    DEFEND_THE_ATTACK_TERRITORY_IDS,
    DEFEND_THE_ATTACK_TURN_STEP,
    TERRITORY_DECK_CARD_IDS,
} from '@ludora/contracts/games/defend-the-attack';
import { vi } from 'vitest';

import { ANA, BRUNO, CARLA, expectMoveRejected, PLAYERS } from '../../../../test/fixtures/defend-the-attack.js';
import { rollDie } from './dice.js';
import type { DefendTheAttackMatchState } from './match-state.js';
import { chooseColor, createDefendTheAttackMatch, recordOpeningRoll } from './opening.js';

vi.mock('./dice.js', () => ({ rollDie: vi.fn() }));
vi.mock('../../shared/shuffle.js', () => ({ shuffle: <T>(values: readonly T[]) => [...values] }));

const setupPlayers = PLAYERS.map(({ memberId, name, guestNumber }) => ({ memberId, name, guestNumber }));

function createColoredMatch(players = setupPlayers) {
    const colors = ['teal', 'raspberry', 'gold', 'violet'] as const;
    return players.reduce<DefendTheAttackMatchState>(
        (state, { memberId }, index) => chooseColor(state, memberId, colors[index]),
        createDefendTheAttackMatch(players),
    );
}

function rollInOrder(state: DefendTheAttackMatchState, rolls: readonly [memberId: string, value: number][]) {
    return rolls.reduce((current, [memberId, value]) => {
        vi.mocked(rollDie).mockReturnValueOnce(value);
        return recordOpeningRoll(current, memberId, current.openingRoll.round);
    }, state);
}

describe('createDefendTheAttackMatch', () => {
    it('starts with color choice, a full shuffled deck, and no hands or missions', () => {
        const match = createDefendTheAttackMatch(setupPlayers);

        expect(match).toMatchObject({ phase: DEFEND_THE_ATTACK_MATCH_PHASE.colors, revision: 0, turn: null, winner: null, missions: {} });
        expect(match.players.every(({ color, exchangeCount }) => color === null && exchangeCount === 0)).toBe(true);
        expect(match.cards).toEqual({ stock: [...TERRITORY_DECK_CARD_IDS], hands: {} });
    });
});

describe('chooseColor', () => {
    it('reserves a color and waits for the other players', () => {
        const match = chooseColor(createDefendTheAttackMatch(setupPlayers), ANA, 'teal');

        expect(match.phase).toBe(DEFEND_THE_ATTACK_MATCH_PHASE.colors);
        expect(match.revision).toBe(1);
        expect(match.players[0].color).toBe('teal');
    });

    it('deals missions and starts the opening roll once every player has a color', () => {
        const match = createColoredMatch();

        expect(match.phase).toBe(DEFEND_THE_ATTACK_MATCH_PHASE.openingRoll);
        expect(match.openingRoll.eligibleMemberIds).toEqual([ANA, BRUNO, CARLA]);
        expect(Object.keys(match.missions)).toEqual([ANA, BRUNO, CARLA]);
    });

    it('ignores choosing the same color again', () => {
        const match = chooseColor(createDefendTheAttackMatch(setupPlayers), ANA, 'teal');

        expect(chooseColor(match, ANA, 'teal')).toBe(match);
    });

    it('rejects changing a reserved color', () => {
        const match = chooseColor(createDefendTheAttackMatch(setupPlayers), ANA, 'teal');

        expectMoveRejected(() => chooseColor(match, ANA, 'gold'), DEFEND_THE_ATTACK_ERROR_CODES.colorLocked);
    });

    it('rejects a color another player reserved', () => {
        const match = chooseColor(createDefendTheAttackMatch(setupPlayers), ANA, 'teal');

        expectMoveRejected(() => chooseColor(match, BRUNO, 'teal'), DEFEND_THE_ATTACK_ERROR_CODES.colorTaken);
    });
});

describe('recordOpeningRoll', () => {
    it('records a roll and waits for the other eligible players', () => {
        const match = rollInOrder(createColoredMatch(), [[ANA, 4]]);

        expect(match.phase).toBe(DEFEND_THE_ATTACK_MATCH_PHASE.openingRoll);
        expect(match.openingRoll.rolls).toEqual([{ memberId: ANA, round: 1, value: 4 }]);
    });

    it('ignores rolls from a past round, a repeated roll, and players outside the tie', () => {
        const opening = createColoredMatch();
        const rolled = rollInOrder(opening, [[ANA, 4]]);
        const tied = rollInOrder(opening, [[ANA, 6], [BRUNO, 6], [CARLA, 2]]);

        expect(recordOpeningRoll(opening, ANA, 2)).toBe(opening);
        expect(recordOpeningRoll(rolled, ANA, 1)).toBe(rolled);
        expect(recordOpeningRoll(tied, CARLA, 2)).toBe(tied);
    });

    it('makes only the players tied for the highest roll roll again', () => {
        const match = rollInOrder(createColoredMatch(), [[ANA, 6], [BRUNO, 6], [CARLA, 2]]);

        expect(match.phase).toBe(DEFEND_THE_ATTACK_MATCH_PHASE.openingRoll);
        expect(match.openingRoll).toMatchObject({ round: 2, eligibleMemberIds: [ANA, BRUNO] });
    });

    it('gives the first turn to the single highest roll and deals every territory with one army', () => {
        const match = rollInOrder(createColoredMatch(), [[ANA, 3], [BRUNO, 5], [CARLA, 1]]);

        expect(match.phase).toBe(DEFEND_THE_ATTACK_MATCH_PHASE.initialPlacement);
        expect(match.firstPlayerId).toBe(BRUNO);
        expect(match.openingRoll.eligibleMemberIds).toEqual([]);
        expect(match.turn).toEqual({ memberId: BRUNO, step: DEFEND_THE_ATTACK_TURN_STEP.reinforcements, round: 0, conqueredThisTurn: false });
        expect(match.territories.map(({ territoryId }) => territoryId).toSorted()).toEqual([...DEFEND_THE_ATTACK_TERRITORY_IDS].toSorted());
        expect(match.territories.every(({ armies }) => armies === 1)).toBe(true);
        // Fourteen territories each, which earn half as many reinforcements and no continent bonus.
        expect(match.reinforcements).toEqual({ total: 7, sources: [{ kind: 'territories', armies: 7 }] });
    });

    it('deals the remaining territories to the players who move last', () => {
        const fourPlayers = [...setupPlayers, { memberId: 'member-dario', name: 'Dario', guestNumber: null }];
        const match = rollInOrder(createColoredMatch(fourPlayers), [[ANA, 6], [BRUNO, 1], [CARLA, 1], ['member-dario', 1]]);
        const countFor = (memberId: string) => match.territories.filter((territory) => territory.memberId === memberId).length;

        expect([ANA, BRUNO, CARLA, 'member-dario'].map(countFor)).toEqual([10, 10, 11, 11]);
    });
});
