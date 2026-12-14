import {
    type AttackResult,
    type BoardTerritory,
    DEFEND_THE_ATTACK_MATCH_PHASE,
    DEFEND_THE_ATTACK_MISSION_KIND,
    DEFEND_THE_ATTACK_VICTORY_KIND,
    type DefendTheAttackMission,
} from '@ludora/contracts/games/defend-the-attack';
import { vi } from 'vitest';

import { ANA, BRUNO, CARLA, createBoard, createTurnsState, findTerritory, PLAYERS } from '../../../../test/fixtures/defend-the-attack.js';
import { shuffle } from '../../shared/shuffle.js';
import type { DefendTheAttackMatchState } from './match-state.js';
import { applyVictory, dealMissions } from './missions.js';

vi.mock('../../shared/shuffle.js', () => ({ shuffle: vi.fn(<T>(values: readonly T[]) => [...values]) }));

const EUROPE_SOUTH_AMERICA_AND_ANOTHER: DefendTheAttackMission = {
    kind: DEFEND_THE_ATTACK_MISSION_KIND.continents,
    continents: ['europe', 'south-america'],
    needsThirdContinent: true,
};
const ELIMINATE_BRUNO: DefendTheAttackMission = {
    kind: DEFEND_THE_ATTACK_MISSION_KIND.elimination,
    targetMemberId: BRUNO,
    targetColor: 'raspberry',
    fallbackTerritoryCount: 24,
};

function reinforce(territories: readonly BoardTerritory[], memberId: string, armies: number) {
    return territories.map((territory) => territory.memberId === memberId ? { ...territory, armies } : territory);
}

/** Returns the state right after `attackerId` conquered Northwest, which Bruno held. */
function conquerNorthwest(previous: DefendTheAttackMatchState, attackerId: string): DefendTheAttackMatchState {
    const territories = previous.territories.map((territory) =>
        territory.territoryId === 'northwest' ? { ...territory, memberId: attackerId } : territory);
    const lastAttack: AttackResult = {
        previousTerritories: [findTerritory(previous.territories, 'alaska'), findTerritory(previous.territories, 'northwest')],
        fromTerritoryId: 'alaska',
        toTerritoryId: 'northwest',
        attacker: { memberId: attackerId, dice: [6], losses: 0 },
        defender: { memberId: BRUNO, dice: [1], losses: 1 },
        conquered: true,
        revision: previous.revision + 1,
    };

    return { ...previous, revision: lastAttack.revision, territories, lastAttack };
}

describe('dealMissions', () => {
    it('deals each player a mission from a deck that adds one elimination mission per colored player', () => {
        const players = [...PLAYERS, { ...PLAYERS[0], memberId: 'member-dario', color: null }];
        const missions = dealMissions(players);
        const deck = vi.mocked(shuffle).mock.lastCall?.[0] as DefendTheAttackMission[];
        const eliminationTargets = deck.flatMap((mission) =>
            mission.kind === DEFEND_THE_ATTACK_MISSION_KIND.elimination ? [mission.targetMemberId] : []);

        expect(Object.keys(missions)).toEqual(players.map(({ memberId }) => memberId));
        expect(new Set(Object.values(missions)).size).toBe(players.length);
        expect(eliminationTargets).toEqual([ANA, BRUNO, CARLA]);
    });
});

describe('applyVictory', () => {
    it('ends the match when the acting player completes their mission', () => {
        const mission: DefendTheAttackMission = { kind: DEFEND_THE_ATTACK_MISSION_KIND.territories, count: 18, minimumArmies: 2 };
        const previous = createTurnsState({ missions: { [ANA]: mission } });
        const next = { ...previous, revision: 11, territories: reinforce(previous.territories, ANA, 2) };

        expect(applyVictory(previous, next, ANA)).toMatchObject({
            phase: DEFEND_THE_ATTACK_MATCH_PHASE.finished,
            winner: { kind: DEFEND_THE_ATTACK_VICTORY_KIND.mission, memberId: ANA, mission, attackRevision: null },
            turn: null,
            reinforcements: null,
        });
    });

    it('ignores missions before the turns start', () => {
        const mission: DefendTheAttackMission = { kind: DEFEND_THE_ATTACK_MISSION_KIND.territories, count: 18, minimumArmies: 2 };
        const previous = createTurnsState({ phase: DEFEND_THE_ATTACK_MATCH_PHASE.initialPlacement, missions: { [ANA]: mission } });
        const next = { ...previous, revision: 11, territories: reinforce(previous.territories, ANA, 2) };

        expect(applyVictory(previous, next, ANA)).toBe(next);
    });

    it('requires a third continent when the mission asks for one', () => {
        // Ana holds Europe and South America; North America is the third continent until she loses Alaska.
        const previous = createTurnsState({ missions: { [ANA]: EUROPE_SOUTH_AMERICA_AND_ANOTHER } });
        const complete = { ...previous, revision: 11, territories: reinforce(previous.territories, ANA, 2) };
        const incomplete = { ...complete, territories: createBoard({ territories: { alaska: { memberId: BRUNO } } }) };

        expect(applyVictory(previous, complete, ANA).winner?.memberId).toBe(ANA);
        expect(applyVictory(previous, incomplete, ANA)).toBe(incomplete);
    });

    it('awards the player whose turn starts when their mission is already complete', () => {
        const previous = createTurnsState({
            missions: { [BRUNO]: { kind: DEFEND_THE_ATTACK_MISSION_KIND.continents, continents: ['asia', 'africa'], needsThirdContinent: false } },
        });
        const next = { ...previous, revision: 11, turn: { ...previous.turn!, memberId: BRUNO } };

        expect(applyVictory(previous, next, ANA).winner?.memberId).toBe(BRUNO);
    });

    it('awards an elimination mission to the player who eliminates the target, with the deciding attack', () => {
        const previous = createTurnsState({
            territories: createBoard({ owners: { africa: CARLA, asia: CARLA }, territories: { northwest: { memberId: BRUNO } } }),
            missions: { [ANA]: ELIMINATE_BRUNO },
        });

        expect(applyVictory(previous, conquerNorthwest(previous, ANA), ANA).winner).toEqual({
            kind: DEFEND_THE_ATTACK_VICTORY_KIND.mission,
            memberId: ANA,
            mission: ELIMINATE_BRUNO,
            attackRevision: 11,
        });
    });

    it('turns an elimination mission into 24 territories once someone else eliminated the target', () => {
        const previous = createTurnsState({
            territories: createBoard({ owners: { africa: CARLA, asia: CARLA } }),
            missions: { [ANA]: ELIMINATE_BRUNO },
        });
        const next = { ...previous, revision: 11, territories: createBoard({ owners: { africa: CARLA, asia: CARLA, oceania: ANA } }) };

        expect(applyVictory(previous, next, ANA).winner).toMatchObject({
            memberId: ANA,
            mission: { kind: DEFEND_THE_ATTACK_MISSION_KIND.territories, count: 24, minimumArmies: 1 },
        });
    });

    it('awards a victory for conquering the whole map', () => {
        const previous = createTurnsState({
            territories: createBoard({ owners: { africa: ANA, asia: ANA, oceania: ANA }, territories: { northwest: { memberId: BRUNO } } }),
        });

        expect(applyVictory(previous, conquerNorthwest(previous, ANA), ANA).winner).toEqual({
            kind: DEFEND_THE_ATTACK_VICTORY_KIND.worldDomination,
            memberId: ANA,
            attackRevision: 11,
        });
    });

    it('announces a completed mission instead of the conquest of the whole map', () => {
        const previous = createTurnsState({
            territories: createBoard({ owners: { africa: ANA, asia: ANA, oceania: ANA }, territories: { northwest: { memberId: BRUNO } } }),
            missions: { [ANA]: EUROPE_SOUTH_AMERICA_AND_ANOTHER },
        });

        expect(applyVictory(previous, conquerNorthwest(previous, ANA), ANA).winner).toMatchObject({
            kind: DEFEND_THE_ATTACK_VICTORY_KIND.mission,
            attackRevision: 11,
        });
    });

    it('leaves the match running when nobody wins', () => {
        const previous = createTurnsState({ missions: { [ANA]: EUROPE_SOUTH_AMERICA_AND_ANOTHER } });
        const next = { ...previous, revision: 11, territories: createBoard({ territories: { alaska: { memberId: BRUNO } } }) };

        expect(applyVictory(previous, next, ANA)).toBe(next);
    });
});
