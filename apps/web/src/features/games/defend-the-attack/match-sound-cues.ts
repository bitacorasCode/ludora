import type { AttackResult, DefendTheAttackMatchView, TerritoryDeckCardId } from '@ludora/contracts/games/defend-the-attack';

import { GAME_SOUND, getDiceRollSound } from '@/features/games/audio/game-sounds';
import type { SoundCue } from '@/features/games/audio/hooks/use-sound-cues';

import type { MatchOutcomeDialog } from './hooks/match/use-match-outcome';
import { DEFEND_THE_ATTACK_STAGE, type DefendTheAttackStage, getViewerTurnKey } from './stage';

type MatchSoundScreen = {
  match: Pick<DefendTheAttackMatchView, 'phase' | 'turn' | 'lastExchange' | 'openingRoll'>;
  memberId: string;
  stage: DefendTheAttackStage;
  attack: { liveAttack: AttackResult | null; isRolling: boolean };
  placement: { draftKey: string | null; confirmedCount: number };
  movement: { draftKey: string | null };
  /** The cards in the received cards dialog while it is on screen. */
  receivedCards: readonly TerritoryDeckCardId[] | null;
  outcome: MatchOutcomeDialog | null;
  isMotionReduced: boolean;
};

/** Each cue follows what the screen shows, so sounds wait for the attack dice like the dialogs do. */
export function getMatchSoundCues(screen: MatchSoundScreen): SoundCue[] {
  const { match, memberId, stage, attack, placement, movement, receivedCards, outcome, isMotionReduced } = screen;
  const rollingAttack = attack.isRolling && !isMotionReduced ? attack.liveAttack : null;
  const revealedAttack = attack.isRolling ? null : attack.liveAttack;
  const openingRollCount = match.openingRoll.rolls.length;
  const viewerWon = stage.kind === DEFEND_THE_ATTACK_STAGE.finished && stage.winner?.memberId === memberId;

  return [
    { id: 'turn', sound: GAME_SOUND.turnStart, key: getViewerTurnKey(match, stage), playsInBackground: true },
    // Without the animation the dice land at once, so only the landing is heard.
    {
      id: 'opening-roll',
      sound: isMotionReduced ? GAME_SOUND.diceSettle : getDiceRollSound(openingRollCount),
      key: openingRollCount,
    },
    { id: 'attack-roll', sound: getDiceRollSound(rollingAttack?.revision ?? 0), key: rollingAttack?.revision ?? null },
    { id: 'attack-result', sound: GAME_SOUND.diceSettle, key: revealedAttack?.revision ?? null },
    { id: 'conquest', sound: GAME_SOUND.tokenPlace, key: revealedAttack?.conquered ? revealedAttack.revision : null },
    { id: 'reinforcement-draft', sound: GAME_SOUND.tokenAdjust, key: placement.draftKey },
    // No confirmation yet is null, so the first one plays.
    { id: 'movement-draft', sound: GAME_SOUND.tokenAdjust, key: movement.draftKey },
    { id: 'reinforcement-confirm', sound: GAME_SOUND.tokenConfirm, key: placement.confirmedCount || null },
    { id: 'received-cards', sound: GAME_SOUND.cardDraw, key: receivedCards?.join() ?? null },
    { id: 'card-exchange', sound: GAME_SOUND.cardExchange, key: match.lastExchange?.revision ?? null },
    { id: 'outcome', sound: viewerWon ? GAME_SOUND.victory : GAME_SOUND.matchOver, key: outcome?.open ? outcome.kind : null },
  ];
}
