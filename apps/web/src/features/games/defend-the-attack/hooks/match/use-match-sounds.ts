'use client';

import type { DefendTheAttackMatchView, TerritoryDeckCardId } from '@ludora/contracts/games/defend-the-attack';

import { GAME_SOUND } from '@/features/games/audio/game-sounds';
import { useSoundCue } from '@/features/games/audio/hooks/use-sound-cue';

import { DEFEND_THE_ATTACK_STAGE, type DefendTheAttackStage } from '../../stage';
import type { MatchOutcomeDialog } from './use-match-outcome';

type MatchSoundsOptions = {
    match: Pick<DefendTheAttackMatchView, 'phase' | 'turn' | 'lastExchange'>;
    memberId: string;
    stage: DefendTheAttackStage;
    receivedCards: readonly TerritoryDeckCardId[] | null;
    outcome: MatchOutcomeDialog | null;
};

/** Each sound follows what the screen shows, so it waits for the attack dice like the dialogs do. */
export function useMatchSounds({ match, memberId, stage, receivedCards, outcome }: MatchSoundsOptions) {
    useSoundCue(GAME_SOUND.turnStart, getViewerTurnCue(match, stage));
    useSoundCue(GAME_SOUND.cardDraw, receivedCards?.join() ?? null);
    useSoundCue(GAME_SOUND.cardExchange, match.lastExchange?.revision ?? null);

    const viewerWon = stage.kind === DEFEND_THE_ATTACK_STAGE.finished && stage.winner?.memberId === memberId;
    useSoundCue(viewerWon ? GAME_SOUND.victory : GAME_SOUND.matchOver, outcome?.open ? outcome.kind : null);
}

/** Identifies each of the viewer's turns; a player takes one turn per round in each phase. */
function getViewerTurnCue({ phase, turn }: MatchSoundsOptions['match'], stage: DefendTheAttackStage) {
    switch (stage.kind) {
        case DEFEND_THE_ATTACK_STAGE.viewerPlacement:
        case DEFEND_THE_ATTACK_STAGE.viewerAttack:
        case DEFEND_THE_ATTACK_STAGE.viewerMovement:
            return turn ? `${phase}:${turn.round}` : null;
        default:
            return null;
    }
}
