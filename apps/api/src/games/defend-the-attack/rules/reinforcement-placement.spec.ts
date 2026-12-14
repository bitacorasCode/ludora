import {
    DEFEND_THE_ATTACK_ERROR_CODES,
    DEFEND_THE_ATTACK_MATCH_PHASE,
    DEFEND_THE_ATTACK_TURN_STEP,
    getReinforcementAllocation,
} from '@ludora/contracts/games/defend-the-attack';

import {
    ANA,
    BRUNO,
    CARLA,
    createBoard,
    createTurnsState,
    expectMoveRejected,
    findTerritory,
} from '../../../../test/fixtures/defend-the-attack.js';
import type { DefendTheAttackMatchState } from './match-state.js';
import { recordReinforcementPlacement } from './reinforcement-placement.js';

const territories = createBoard();

function createPlacementState(memberId: string, overrides: Partial<DefendTheAttackMatchState> = {}) {
    return createTurnsState({
        phase: DEFEND_THE_ATTACK_MATCH_PHASE.initialPlacement,
        turn: { memberId, step: DEFEND_THE_ATTACK_TURN_STEP.reinforcements, round: 0, conqueredThisTurn: false },
        reinforcements: getReinforcementAllocation(territories, memberId),
        ...overrides,
    });
}

describe('recordReinforcementPlacement', () => {
    describe('during initial placement', () => {
        it('adds the armies and passes the placement to the next seat', () => {
            // Ana owns twenty territories, so she places half as many armies.
            const match = recordReinforcementPlacement(createPlacementState(ANA), ANA, 10, [
                { territoryId: 'alaska', armies: 6 },
                { territoryId: 'germany', armies: 4 },
            ]);

            expect(findTerritory(match.territories, 'alaska').armies).toBe(7);
            expect(findTerritory(match.territories, 'germany').armies).toBe(5);
            expect(match.phase).toBe(DEFEND_THE_ATTACK_MATCH_PHASE.initialPlacement);
            expect(match.turn).toMatchObject({ memberId: BRUNO, step: DEFEND_THE_ATTACK_TURN_STEP.reinforcements, round: 0 });
            expect(match.reinforcements?.total).toBe(9);
            expect(match.revision).toBe(11);
        });

        it('starts the first round of attacks once the placement returns to the first player', () => {
            const match = recordReinforcementPlacement(createPlacementState(CARLA), CARLA, 10, [{ territoryId: 'australia', armies: 3 }]);

            expect(match.phase).toBe(DEFEND_THE_ATTACK_MATCH_PHASE.turns);
            expect(match.turn).toEqual({ memberId: ANA, step: DEFEND_THE_ATTACK_TURN_STEP.attack, round: 1, conqueredThisTurn: false });
            expect(match.reinforcements).toBeNull();
        });
    });

    it('lets the same player attack after placing their turn reinforcements', () => {
        const state = createPlacementState(ANA, { phase: DEFEND_THE_ATTACK_MATCH_PHASE.turns });
        const match = recordReinforcementPlacement(state, ANA, 10, [{ territoryId: 'alaska', armies: 10 }]);

        expect(match.turn).toMatchObject({ memberId: ANA, step: DEFEND_THE_ATTACK_TURN_STEP.attack });
        expect(match.reinforcements).toBeNull();
    });

    it.each([
        ['leaves armies unplaced', [{ territoryId: 'alaska', armies: 9 }]],
        ['places more armies than assigned', [{ territoryId: 'alaska', armies: 11 }]],
        ['places armies in an enemy territory', [{ territoryId: 'china', armies: 10 }]],
        ['repeats a territory', [{ territoryId: 'alaska', armies: 5 }, { territoryId: 'alaska', armies: 5 }]],
    ] as const)('rejects a placement that %s', (_case, placements) => {
        expectMoveRejected(
            () => recordReinforcementPlacement(createPlacementState(ANA), ANA, 10, placements),
            DEFEND_THE_ATTACK_ERROR_CODES.reinforcementInvalid,
        );
    });

    it('rejects a continent bonus placed outside its continent', () => {
        // Ana holds three continents: 10 armies for territories plus 5, 2, and 5 that must stay in each continent.
        const state = createPlacementState(ANA, {
            phase: DEFEND_THE_ATTACK_MATCH_PHASE.turns,
            reinforcements: getReinforcementAllocation(territories, ANA, { includeContinentBonuses: true }),
        });

        expectMoveRejected(
            () => recordReinforcementPlacement(state, ANA, 10, [{ territoryId: 'germany', armies: 22 }]),
            DEFEND_THE_ATTACK_ERROR_CODES.reinforcementInvalid,
        );
        expect(() => recordReinforcementPlacement(state, ANA, 10, [
            { territoryId: 'germany', armies: 15 },
            { territoryId: 'alaska', armies: 5 },
            { territoryId: 'argentina', armies: 2 },
        ])).not.toThrow();
    });

    it('rejects placing reinforcements after the reinforcement step', () => {
        expectMoveRejected(
            () => recordReinforcementPlacement(createTurnsState(), ANA, 10, [{ territoryId: 'alaska', armies: 10 }]),
            DEFEND_THE_ATTACK_ERROR_CODES.reinforcementStepRequired,
        );
    });
});
