'use client';

import { THOUSAND_MATCH_PHASE, type ThousandMatchView } from '@ludora/contracts/games/thousand';

import { useMemberName } from '@/features/rooms/hooks/use-member-name';

import type { ThousandSeatPlayer } from '../types';

/**
 * Display data for each seat, in the match's turn order. While `isRevealingFirstPlayer`,
 * seats keep their first-player cards and only the winner's stays bright.
 */
export function useSeatPlayers(match: ThousandMatchView, isRevealingFirstPlayer: boolean): ThousandSeatPlayer[] {
  const memberName = useMemberName();
  const { firstPlayerDraw, dealerId, turn } = match;
  const isDrawingFirstPlayer = match.phase === THOUSAND_MATCH_PHASE.firstPlayerDraw || isRevealingFirstPlayer;

  return match.players.map((player) => {
    const draw = isDrawingFirstPlayer
      ? firstPlayerDraw.draws.find((entry) => entry.memberId === player.memberId)
      : undefined;

    return {
      memberId: player.memberId,
      name: memberName(player),
      handCount: player.handCount,
      isDealer: player.memberId === dealerId,
      isTurn: player.memberId === turn?.memberId,
      firstPlayerCard: draw?.card ?? null,
      isOutOfFirstPlayerDraw: isRevealingFirstPlayer
        ? player.memberId !== match.firstPlayerId
        : Boolean(draw && draw.round < firstPlayerDraw.round && !firstPlayerDraw.eligibleMemberIds.includes(player.memberId)),
    };
  });
}
