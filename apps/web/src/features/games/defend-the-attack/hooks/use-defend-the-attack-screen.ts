'use client';

import { DEFEND_THE_ATTACK_GAME_ID } from '@ludora/contracts/games';
import { getCardExchangeArmies } from '@ludora/contracts/games/defend-the-attack';

import { useTurnAlert } from '@/features/games/alerts/hooks/use-turn-alert';
import { useSoundCues } from '@/features/games/audio/hooks/use-sound-cues';
import { usePrefersReducedMotion } from '@/hooks';

import type { CardExchangeOptions } from '../components/cards/match-card-hand';
import { findPlayer, getMatchSeats } from '../components/match/match-seats';
import { getMatchSoundCues } from '../match-sound-cues';
import { DEFEND_THE_ATTACK_STAGE, getViewerTurnKey } from '../stage';
import type { DefendTheAttackRoom } from '../types';
import { getViewerMission } from '../viewer-mission';
import { createViewerMoves } from '../viewer-moves';
import { useBoardInteraction } from './board/use-board-interaction';
import { useMatchBoardView } from './board/use-match-board-view';
import { useMatchOutcome } from './match/use-match-outcome';
import { useMatchSeatPlayers } from './match/use-match-seat-players';
import { useMatchStatusText } from './match/use-match-status-text';
import { useCardExchangeFeedback } from './turn/use-card-exchange-feedback';
import { useDefendTheAttackMatch } from './use-defend-the-attack-match';

export function useDefendTheAttackScreen(roomId: string, room: DefendTheAttackRoom) {
    const { match, memberId, stage, pending, receivedCards, dismissReceivedCards, moves } = useDefendTheAttackMatch(roomId, room);
    const view = useMatchBoardView();
    const board = useBoardInteraction({ match, memberId, stage, pending, moves });
    const { feedback, placement, attack, movement } = board;
    const { players, playerColors, claimedColors } = useMatchSeatPlayers(match, board.territories);
    const status = useMatchStatusText({ stage, match, memberId, players, placement, attack, movement, isRolling: feedback.isRolling });
    const outcome = useMatchOutcome({ match, memberId, players, feedback, status });
    const exchangeFeedback = useCardExchangeFeedback(match.lastExchange, players);

    const viewerMoves = createViewerMoves(moves, { board, focusTerritory: view.focusTerritory });
    // Received cards wait for the attack dice to settle and give way to the victory dialog.
    const showReceivedCards = receivedCards !== null && !match.winner && !feedback.isRolling;

    const isMotionReduced = usePrefersReducedMotion();
    useSoundCues(getMatchSoundCues({
        match, memberId, stage, attack: feedback, placement, movement, receivedCards: showReceivedCards ? receivedCards.cards : null, outcome: outcome.dialog, isMotionReduced,
    }));
    useTurnAlert(DEFEND_THE_ATTACK_GAME_ID, getViewerTurnKey(match, stage));
    const exchangeCount = findPlayer(players, memberId)?.exchangeCount ?? 0;

    const exchange: CardExchangeOptions | null = stage.kind === DEFEND_THE_ATTACK_STAGE.viewerPlacement && stage.canExchangeCards
        ? {
            armies: getCardExchangeArmies(exchangeCount),
            isPending: pending.isExchangingCards,
            memberId,
            territories: match.territories,
            submit: viewerMoves.exchangeCards,
        }
        : null;

    return {
        match,
        memberId,
        stage,
        pending,
        view,
        board,
        seats: { players, playerColors, claimedColors, ...getMatchSeats(players, memberId) },
        outcome,
        exchangeFeedback,
        mission: getViewerMission({ match, memberId, stage, territories: board.territories, isRolling: feedback.isRolling }),
        cards: {
            hand: match.cards.hand,
            stockCount: match.cards.stockCount,
            received: showReceivedCards
                ? {
                    cards: receivedCards.cards,
                    fromName: receivedCards.fromMemberId === null ? null : findPlayer(players, receivedCards.fromMemberId)?.name ?? '',
                }
                : null,
            dismissReceived: dismissReceivedCards,
            exchangeCount,
            exchange,
        },
        moves: viewerMoves,
    };
}

export type DefendTheAttackScreen = ReturnType<typeof useDefendTheAttackScreen>;
