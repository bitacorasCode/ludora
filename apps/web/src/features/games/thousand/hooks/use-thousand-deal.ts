'use client';

import { THOUSAND_HAND_SIZE, THOUSAND_MATCH_PHASE, type ThousandMatchView } from '@ludora/contracts/games/thousand';

import { useDealAnimation } from '../../cards/hooks/use-deal-animation';

/** How long everyone's first-player card stays on the table before the deal. */
const FIRST_PLAYER_REVEAL_MS = 2000;

// The server deals one card at a time, starting with the first player.
function getDealingOrder(match: ThousandMatchView) {
  const memberIds = match.players.map(({ memberId }) => memberId);
  const firstSeat = Math.max(0, memberIds.indexOf(match.firstPlayerId ?? ''));

  return [...memberIds.slice(firstSeat), ...memberIds.slice(0, firstSeat)];
}

/** Shows who goes first, then replays the 12-card deal. */
export function useThousandDeal(match: ThousandMatchView) {
  return useDealAnimation({
    dealingOrder: getDealingOrder(match),
    cardsPerHand: THOUSAND_HAND_SIZE,
    isDealt: match.phase !== THOUSAND_MATCH_PHASE.firstPlayerDraw,
    startDelayMs: FIRST_PLAYER_REVEAL_MS,
  });
}
