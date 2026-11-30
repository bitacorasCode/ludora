'use client';

import { MIL_MATCH_PHASE, type MilMatchView } from '@ludora/contracts/games/mil';
import { useTranslations } from 'next-intl';

import type { MilSeatPlayer } from '../components/mil-seat';

/** Display data for each seat, in the match's turn order. */
export function useSeatPlayers(match: MilMatchView): MilSeatPlayer[] {
  const guests = useTranslations('Rooms.members');
  const { firstPlayerDraw, dealerId, turn } = match;
  const isDrawingFirstPlayer = match.phase === MIL_MATCH_PHASE.firstPlayerDraw;

  return match.players.map((player) => {
    const draw = isDrawingFirstPlayer
      ? firstPlayerDraw.draws.find((entry) => entry.memberId === player.memberId)
      : undefined;

    return {
      memberId: player.memberId,
      name: player.guestNumber === null
        ? player.name ?? guests('guest')
        : guests('guestAlias', { number: player.guestNumber }),
      handCount: player.handCount,
      isDealer: player.memberId === dealerId,
      isTurn: player.memberId === turn?.memberId,
      firstPlayerCard: draw?.card ?? null,
      isOutOfFirstPlayerDraw: Boolean(draw && draw.round < firstPlayerDraw.round
        && !firstPlayerDraw.eligibleMemberIds.includes(player.memberId)),
    };
  });
}
