'use client';

import type { ThousandMatchView } from '@ludora/contracts/games/thousand';

import { useSeatPlayers } from './use-seat-players';
import { useThousandDeal } from './use-thousand-deal';

/**
 * What the table shows right now. While the deal plays, hands fill up as cards land
 * and the first discard is still inside the stock.
 */
export function useThousandTable(match: ThousandMatchView, memberId: string) {
  const deal = useThousandDeal(match);
  const { isDealing, isWaitingToStart } = deal;
  const players = useSeatPlayers(match, isWaitingToStart)
    .map((player) => ({ ...player, handCount: deal.getDealtCount(player.memberId) ?? player.handCount }));
  const viewerIndex = players.findIndex((player) => player.memberId === memberId);
  const viewer = players[viewerIndex];
  // Opponents follow turn order, starting with the player after the viewer.
  const opponents = viewer ? [...players.slice(viewerIndex + 1), ...players.slice(0, viewerIndex)] : players;

  function findName(id: string | null | undefined) {
    return players.find((player) => player.memberId === id)?.name ?? '';
  }

  return {
    deal,
    viewer,
    opponents,
    findName,
    stockCount: isDealing ? match.stockCount + match.discardPile.length + deal.undealtCount : match.stockCount,
    discardPile: isDealing ? [] : match.discardPile,
    hand: match.hand.slice(0, deal.getDealtCount(memberId) ?? match.hand.length),
  };
}

export type ThousandTable = ReturnType<typeof useThousandTable>;
