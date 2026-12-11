import type { AttackResult, DefendTheAttackMatchView, TerritoryDeckCardId } from '@ludora/contracts/games/defend-the-attack';

import { GAME_SOUND, getDiceRollSound } from '@/features/games/audio/game-sounds';
import type { SoundCue } from '@/features/games/audio/hooks/use-sound-cues';

import type { MatchOutcomeDialog } from './hooks/match/use-match-outcome';
import { DEFEND_THE_ATTACK_STAGE, type DefendTheAttackStage } from './stage';

type MatchSoundScreen = {
  match: Pick<DefendTheAttackMatchView, 'phase' | 'turn' | 'lastExchange' | 'openingRoll'>;
  memberId: string;
  stage: DefendTheAttackStage;
  attack: { liveAttack: AttackResult | null; isRolling: boolean };
  /** The cards in the received cards dialog while it is on screen. */
  receivedCards: readonly TerritoryDeckCardId[] | null;
  outcome: MatchOutcomeDialog | null;
  isMotionReduced: boolean;
};

/** Each cue follows what the screen shows, so sounds wait for the attack dice like the dialogs do. */
export function getMatchSoundCues(screen: MatchSoundScreen): SoundCue[] {
  const { match, memberId, stage, attack, receivedCards, outcome, isMotionReduced } = screen;
  const rollingAttack = attack.isRolling && !isMotionReduced ? attack.liveAttack : null;
  const revealedAttack = attack.isRolling ? null : attack.liveAttack;
  const openingRollCount = match.openingRoll.rolls.length;
  const viewerWon = stage.kind === DEFEND_THE_ATTACK_STAGE.finished && stage.winner?.memberId === memberId;

  return [
    { id: 'turn', sound: GAME_SOUND.turnStart, key: getViewerTurnKey(screen) },
    // Without the animation the dice land at once, so only the landing is heard.
    {
      id: 'opening-roll',
      sound: isMotionReduced ? GAME_SOUND.diceSettle : getDiceRollSound(openingRollCount),
      key: openingRollCount,
    },
    { id: 'attack-roll', sound: getDiceRollSound(rollingAttack?.revision ?? 0), key: rollingAttack?.revision ?? null },
    { id: 'attack-result', sound: GAME_SOUND.diceSettle, key: revealedAttack?.revision ?? null },
    { id: 'conquest', sound: GAME_SOUND.tokenPlace, key: revealedAttack?.conquered ? revealedAttack.revision : null },
    { id: 'received-cards', sound: GAME_SOUND.cardDraw, key: receivedCards?.join() ?? null },
    { id: 'card-exchange', sound: GAME_SOUND.cardExchange, key: match.lastExchange?.revision ?? null },
    { id: 'outcome', sound: viewerWon ? GAME_SOUND.victory : GAME_SOUND.matchOver, key: outcome?.open ? outcome.kind : null },
  ];
}

/** Identifies each of the viewer's turns; a player takes one turn per round in each phase. */
function getViewerTurnKey({ match: { phase, turn }, stage }: MatchSoundScreen) {
  switch (stage.kind) {
    case DEFEND_THE_ATTACK_STAGE.viewerPlacement:
    case DEFEND_THE_ATTACK_STAGE.viewerAttack:
    case DEFEND_THE_ATTACK_STAGE.viewerMovement:
      return turn ? `${phase}:${turn.round}` : null;
    default:
      return null;
  }
}
