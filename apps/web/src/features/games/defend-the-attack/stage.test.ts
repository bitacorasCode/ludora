import {
  DEFEND_THE_ATTACK_MATCH_PHASE,
  DEFEND_THE_ATTACK_TURN_STEP,
  DEFEND_THE_ATTACK_VICTORY_KIND,
  REINFORCEMENT_SOURCE,
  type ReinforcementAllocation,
} from '@ludora/contracts/games/defend-the-attack';
import { describe, expect, it } from 'vitest';

import { createMatchView, createTurn, OPPONENT, VIEWER } from '../../../../test/fixtures/defend-the-attack';
import { DEFEND_THE_ATTACK_STAGE, getDefendTheAttackStage, getViewerTurnKey } from './stage';

const reinforcements: ReinforcementAllocation = { total: 5, sources: [{ kind: REINFORCEMENT_SOURCE.territories, armies: 5 }] };
const placementTurn = createTurn({ step: DEFEND_THE_ATTACK_TURN_STEP.reinforcements });
const threeCards = ['alaska', 'argentina', 'china'] as const;

describe('getDefendTheAttackStage', () => {
  it('asks the viewer for a color until they choose one', () => {
    const players = createMatchView().players.map((player) => player.memberId === VIEWER ? { ...player, color: null } : player);

    expect(getDefendTheAttackStage(createMatchView({ phase: DEFEND_THE_ATTACK_MATCH_PHASE.colors, players }), VIEWER).kind)
      .toBe(DEFEND_THE_ATTACK_STAGE.chooseColor);
    expect(getDefendTheAttackStage(createMatchView({ phase: DEFEND_THE_ATTACK_MATCH_PHASE.colors }), VIEWER).kind)
      .toBe(DEFEND_THE_ATTACK_STAGE.waitingForColors);
  });

  it.each([
    ['an eligible viewer who has not rolled', { round: 1, eligibleMemberIds: [VIEWER], rolls: [] }, { isTie: false, canRoll: true }],
    ['a viewer who already rolled', {
      round: 1, eligibleMemberIds: [VIEWER], rolls: [{ memberId: VIEWER, round: 1, value: 3 }],
    }, { isTie: false, canRoll: false }],
    ['a viewer outside the tie', { round: 2, eligibleMemberIds: [OPPONENT], rolls: [] }, { isTie: true, canRoll: false }],
  ])('lets the opening roll reflect %s', (_case, openingRoll, expected) => {
    const match = createMatchView({ phase: DEFEND_THE_ATTACK_MATCH_PHASE.openingRoll, openingRoll });

    expect(getDefendTheAttackStage(match, VIEWER)).toEqual({ kind: DEFEND_THE_ATTACK_STAGE.openingRoll, ...expected });
  });

  it('offers a card exchange during turn reinforcements with three cards', () => {
    const match = createMatchView({ turn: placementTurn, reinforcements, cards: { stockCount: 30, hand: [...threeCards] } });

    expect(getDefendTheAttackStage(match, VIEWER)).toEqual({ kind: DEFEND_THE_ATTACK_STAGE.viewerPlacement, canExchangeCards: true });
  });

  it.each([
    ['during initial placement', { phase: DEFEND_THE_ATTACK_MATCH_PHASE.initialPlacement }],
    ['with fewer than three cards', { cards: { stockCount: 30, hand: ['alaska' as const, 'china' as const] } }],
    ['after an exchange this turn', {
      reinforcements: {
        total: 9,
        sources: [{ kind: REINFORCEMENT_SOURCE.territories, armies: 5 }, { kind: REINFORCEMENT_SOURCE.cardExchange, armies: 4 }],
      } satisfies ReinforcementAllocation,
    }],
  ])('offers no card exchange %s', (_case, overrides) => {
    const match = createMatchView({ turn: placementTurn, reinforcements, cards: { stockCount: 30, hand: [...threeCards] }, ...overrides });

    expect(getDefendTheAttackStage(match, VIEWER)).toEqual({ kind: DEFEND_THE_ATTACK_STAGE.viewerPlacement, canExchangeCards: false });
  });

  it('shows how many armies another player is placing', () => {
    const match = createMatchView({ turn: createTurn({ memberId: OPPONENT, step: DEFEND_THE_ATTACK_TURN_STEP.reinforcements }), reinforcements });

    expect(getDefendTheAttackStage(match, VIEWER)).toEqual({ kind: DEFEND_THE_ATTACK_STAGE.otherPlacement, playerId: OPPONENT, armies: 5 });
  });

  it.each([
    [DEFEND_THE_ATTACK_TURN_STEP.attack, DEFEND_THE_ATTACK_STAGE.viewerAttack],
    [DEFEND_THE_ATTACK_TURN_STEP.movement, DEFEND_THE_ATTACK_STAGE.viewerMovement],
  ])('follows the viewer through the %s step', (step, kind) => {
    const match = createMatchView({ turn: createTurn({ step, conqueredThisTurn: true }) });

    expect(getDefendTheAttackStage(match, VIEWER)).toEqual({ kind, conqueredThisTurn: true });
  });

  it('shows the step of another player\'s turn', () => {
    const match = createMatchView({ turn: createTurn({ memberId: OPPONENT, step: DEFEND_THE_ATTACK_TURN_STEP.movement }) });

    expect(getDefendTheAttackStage(match, VIEWER)).toEqual({
      kind: DEFEND_THE_ATTACK_STAGE.otherTurn,
      playerId: OPPONENT,
      step: DEFEND_THE_ATTACK_TURN_STEP.movement,
    });
  });

  it('shows the winner of a finished match', () => {
    const winner = { kind: DEFEND_THE_ATTACK_VICTORY_KIND.worldDomination, memberId: OPPONENT, attackRevision: 9 } as const;
    const match = createMatchView({ phase: DEFEND_THE_ATTACK_MATCH_PHASE.finished, turn: null, winner });

    expect(getDefendTheAttackStage(match, VIEWER)).toEqual({ kind: DEFEND_THE_ATTACK_STAGE.finished, winner });
  });
});

describe('getViewerTurnKey', () => {
  function keyFor(overrides: Parameters<typeof createMatchView>[0]) {
    const match = createMatchView(overrides);
    return getViewerTurnKey(match, getDefendTheAttackStage(match, VIEWER));
  }

  it('identifies each of the viewer\'s turns by phase and round', () => {
    expect(keyFor({ turn: createTurn({ round: 2 }) })).toBe('turns:2');
    expect(keyFor({ turn: createTurn({ round: 3, step: DEFEND_THE_ATTACK_TURN_STEP.movement }) })).toBe('turns:3');
    expect(keyFor({ phase: DEFEND_THE_ATTACK_MATCH_PHASE.initialPlacement, turn: placementTurn, reinforcements }))
      .toBe('initial-placement:2');
  });

  it('keeps the same key for every step of one turn', () => {
    const placing = keyFor({ turn: placementTurn, reinforcements });
    const attacking = keyFor({ turn: createTurn() });

    expect(placing).toBe(attacking);
  });

  it('is null while someone else plays or the match is over', () => {
    expect(keyFor({ turn: createTurn({ memberId: OPPONENT }) })).toBeNull();
    expect(keyFor({ phase: DEFEND_THE_ATTACK_MATCH_PHASE.finished, turn: null })).toBeNull();
  });
});
