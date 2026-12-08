'use client';

import { getCardExchangeArmies } from '@ludora/contracts/games/defend-the-attack';

import type { CardExchangeOptions } from '../components/cards/match-card-hand';
import { findPlayer, getMatchSeats } from '../components/match/match-seats';
import { DEFEND_THE_ATTACK_STAGE } from '../stage';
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

/**
 * Everything the match screen needs: the synced match and its stage, what the viewer is
 * doing on the board, the seats, the status line and outcome, and the moves the
 * controls trigger.
 */
export function useDefendTheAttackScreen(roomId: string, room: DefendTheAttackRoom) {
  const { match, memberId, stage, pending, drawnCard, dismissDrawnCard, moves } = useDefendTheAttackMatch(roomId, room);
  const view = useMatchBoardView();
  const board = useBoardInteraction({ match, memberId, stage, pending, moves });
  const { feedback, placement, attack, movement } = board;
  const { players, playerColors, claimedColors } = useMatchSeatPlayers(match, board.territories);
  const status = useMatchStatusText({ stage, match, memberId, players, placement, attack, movement, isRolling: feedback.isRolling });
  const outcome = useMatchOutcome({ match, memberId, players, feedback, status });
  const exchangeFeedback = useCardExchangeFeedback(match.lastExchange, players);
  const viewerMoves = createViewerMoves(moves, { board, focusTerritory: view.focusTerritory });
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
      drawnCard: match.winner ? null : drawnCard,
      dismissDrawnCard,
      exchangeCount,
      exchange,
    },
    moves: viewerMoves,
  };
}

export type DefendTheAttackScreen = ReturnType<typeof useDefendTheAttackScreen>;
