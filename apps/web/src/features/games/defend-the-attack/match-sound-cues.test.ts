import {
  type AttackResult,
  DEFEND_THE_ATTACK_MATCH_PHASE,
  DEFEND_THE_ATTACK_VICTORY_KIND,
  type DefendTheAttackMatchView,
} from '@ludora/contracts/games/defend-the-attack';
import { describe, expect, it } from 'vitest';

import { GAME_SOUND, getDiceRollSound } from '@/features/games/audio/game-sounds';

import { createMatchView, createTurn, OPPONENT, VIEWER } from '../../../../test/fixtures/defend-the-attack';
import { MATCH_OUTCOME, type MatchOutcomeDialog } from './hooks/match/use-match-outcome';
import { getMatchSoundCues } from './match-sound-cues';
import { getDefendTheAttackStage } from './stage';

const attack: AttackResult = {
  previousTerritories: [
    { territoryId: 'alaska', memberId: OPPONENT, armies: 3 },
    { territoryId: 'northwest', memberId: VIEWER, armies: 1 },
  ],
  fromTerritoryId: 'alaska',
  toTerritoryId: 'northwest',
  attacker: { memberId: OPPONENT, dice: [6, 2], losses: 0 },
  defender: { memberId: VIEWER, dice: [4], losses: 1 },
  conquered: true,
  revision: 7,
};

type ScreenOverrides = {
  match?: Partial<DefendTheAttackMatchView>;
  attack?: { liveAttack: AttackResult | null; isRolling: boolean };
  placement?: { draftKey: string | null; confirmedCount: number };
  movement?: { draftKey: string | null };
  receivedCards?: Parameters<typeof getMatchSoundCues>[0]['receivedCards'];
  outcome?: MatchOutcomeDialog | null;
  isMotionReduced?: boolean;
};

function getCues(overrides: ScreenOverrides = {}) {
  const match = createMatchView(overrides.match);
  return getMatchSoundCues({
    match,
    memberId: VIEWER,
    stage: getDefendTheAttackStage(match, VIEWER),
    attack: overrides.attack ?? { liveAttack: null, isRolling: false },
    placement: overrides.placement ?? { draftKey: null, confirmedCount: 0 },
    movement: overrides.movement ?? { draftKey: null },
    receivedCards: overrides.receivedCards ?? null,
    outcome: overrides.outcome ?? null,
    isMotionReduced: overrides.isMotionReduced ?? false,
  });
}

function findCue(cues: ReturnType<typeof getCues>, id: string) {
  const cue = cues.find((entry) => entry.id === id);
  if (!cue) throw new Error(`Missing cue ${id}.`);

  return cue;
}

function victoryDialog(open: boolean): MatchOutcomeDialog {
  return { kind: MATCH_OUTCOME.victory, open, title: '', description: '', dismiss: () => {} };
}

describe('getMatchSoundCues', () => {
  it('keys the turn chime by the viewer\'s turn and lets only it play in the background', () => {
    const cues = getCues();

    expect(findCue(cues, 'turn')).toEqual({ id: 'turn', sound: GAME_SOUND.turnStart, key: 'turns:2', playsInBackground: true });
    expect(cues.filter((cue) => cue.playsInBackground).map(({ id }) => id)).toEqual(['turn']);
    expect(findCue(getCues({ match: { turn: createTurn({ memberId: OPPONENT }) } }), 'turn').key).toBeNull();
  });

  it('plays the rolling dice while an attack animates', () => {
    const cues = getCues({ attack: { liveAttack: attack, isRolling: true } });

    expect(findCue(cues, 'attack-roll')).toMatchObject({ sound: getDiceRollSound(attack.revision), key: attack.revision });
    expect(findCue(cues, 'attack-result').key).toBeNull();
    expect(findCue(cues, 'conquest').key).toBeNull();
  });

  it('plays the landing dice, and the token for a conquest, once the result appears', () => {
    const conquest = getCues({ attack: { liveAttack: attack, isRolling: false } });
    const repelled = getCues({ attack: { liveAttack: { ...attack, conquered: false }, isRolling: false } });

    expect(findCue(conquest, 'attack-roll').key).toBeNull();
    expect(findCue(conquest, 'attack-result')).toMatchObject({ sound: GAME_SOUND.diceSettle, key: attack.revision });
    expect(findCue(conquest, 'conquest')).toMatchObject({ sound: GAME_SOUND.tokenPlace, key: attack.revision });
    expect(findCue(repelled, 'conquest').key).toBeNull();
  });

  it('skips the rolling sound and plays the landing for opening rolls when motion is reduced', () => {
    const openingRoll = { round: 1, eligibleMemberIds: [VIEWER], rolls: [{ memberId: OPPONENT, round: 1, value: 4 }] };
    const animated = getCues({ match: { phase: DEFEND_THE_ATTACK_MATCH_PHASE.openingRoll, openingRoll } });
    const reduced = getCues({
      match: { phase: DEFEND_THE_ATTACK_MATCH_PHASE.openingRoll, openingRoll },
      attack: { liveAttack: attack, isRolling: true },
      isMotionReduced: true,
    });

    expect(findCue(animated, 'opening-roll')).toMatchObject({ sound: getDiceRollSound(1), key: 1 });
    expect(findCue(reduced, 'opening-roll')).toMatchObject({ sound: GAME_SOUND.diceSettle, key: 1 });
    expect(findCue(reduced, 'attack-roll').key).toBeNull();
  });

  it('plays a tick for each draft edit and a knock for each accepted placement', () => {
    const editing = getCues({ placement: { draftKey: '10:2', confirmedCount: 0 } });
    const confirmed = getCues({ placement: { draftKey: null, confirmedCount: 1 } });

    expect(findCue(editing, 'reinforcement-draft')).toMatchObject({ sound: GAME_SOUND.tokenAdjust, key: '10:2' });
    expect(findCue(editing, 'reinforcement-confirm').key).toBeNull();
    expect(findCue(confirmed, 'reinforcement-confirm')).toMatchObject({ sound: GAME_SOUND.tokenConfirm, key: 1 });
  });

  it('plays the same tick for each edit of the movement draft', () => {
    const cues = getCues({ movement: { draftKey: '10:3' } });

    expect(findCue(cues, 'movement-draft')).toMatchObject({ sound: GAME_SOUND.tokenAdjust, key: '10:3' });
    expect(findCue(getCues(), 'movement-draft').key).toBeNull();
  });

  it('keys the card sounds by the cards on screen and the latest exchange', () => {
    const cues = getCues({
      receivedCards: ['alaska', 'wild-1'],
      match: { lastExchange: { memberId: OPPONENT, revision: 8, territoryBonuses: [] } },
    });

    expect(findCue(cues, 'received-cards')).toMatchObject({ sound: GAME_SOUND.cardDraw, key: 'alaska,wild-1' });
    expect(findCue(cues, 'card-exchange')).toMatchObject({ sound: GAME_SOUND.cardExchange, key: 8 });
    expect(findCue(getCues(), 'received-cards').key).toBeNull();
  });

  it('plays the victory for the winner and the match over for everyone else when the result dialog opens', () => {
    const finished = (memberId: string) => ({
      phase: DEFEND_THE_ATTACK_MATCH_PHASE.finished,
      turn: null,
      winner: { kind: DEFEND_THE_ATTACK_VICTORY_KIND.worldDomination, memberId, attackRevision: 7 } as const,
    });

    expect(findCue(getCues({ match: finished(VIEWER), outcome: victoryDialog(true) }), 'outcome'))
      .toMatchObject({ sound: GAME_SOUND.victory, key: MATCH_OUTCOME.victory });
    expect(findCue(getCues({ match: finished(OPPONENT), outcome: victoryDialog(true) }), 'outcome'))
      .toMatchObject({ sound: GAME_SOUND.matchOver, key: MATCH_OUTCOME.victory });
    expect(findCue(getCues({ match: finished(VIEWER), outcome: victoryDialog(false) }), 'outcome').key).toBeNull();
  });
});
