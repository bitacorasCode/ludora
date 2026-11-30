'use client';

import { MIL_HAND_SIZE, MIL_MATCH_PHASE, type MilMatchView } from '@ludora/contracts/games/mil';
import { useCallback, useEffect, useState } from 'react';

import { DEAL_INTERVAL_MS, prefersReducedMotion } from '../deal-motion';

export type DealFlight = { index: number; memberId: string };

// The server deals one card at a time, starting with the first player.
function getDealingOrder(match: MilMatchView) {
  const memberIds = match.players.map(({ memberId }) => memberId);
  const firstSeat = Math.max(0, memberIds.indexOf(match.firstPlayerId ?? ''));

  return [...memberIds.slice(firstSeat), ...memberIds.slice(0, firstSeat)];
}

/**
 * Replays the deal when this page sees the match move from the first-player draw
 * to play. Pages opened after the deal show the dealt hands immediately.
 */
export function useDealAnimation(match: MilMatchView) {
  const [dealtBeforeMount] = useState(match.firstPlayerId !== null);
  const [launched, setLaunched] = useState(0);
  const [arrived, setArrived] = useState(0);
  const [isSkipped, setIsSkipped] = useState(false);
  const dealingOrder = getDealingOrder(match);
  const seatCount = dealingOrder.length;
  const total = MIL_HAND_SIZE * seatCount;
  const isDealing = !dealtBeforeMount && !isSkipped && match.phase === MIL_MATCH_PHASE.playing && arrived < total;

  useEffect(() => {
    if (!isDealing) return;

    if (prefersReducedMotion()) {
      const skip = window.setTimeout(() => setIsSkipped(true));
      return () => window.clearTimeout(skip);
    }

    const timer = window.setInterval(() => setLaunched((count) => Math.min(count + 1, total)), DEAL_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [isDealing, total]);

  const arrive = useCallback(() => setArrived((count) => count + 1), []);

  /** Cards that reached this seat so far, or null when no deal is playing. */
  function getDealtCount(memberId: string) {
    if (!isDealing) return null;

    const seat = dealingOrder.indexOf(memberId);
    return Math.floor(arrived / seatCount) + (seat < arrived % seatCount ? 1 : 0);
  }

  const flights: DealFlight[] = isDealing
    ? Array.from({ length: launched - arrived }, (_, offset) => {
      const index = arrived + offset;
      return { index, memberId: dealingOrder[index % seatCount] };
    })
    : [];

  return { isDealing, flights, undealtCount: isDealing ? total - launched : 0, getDealtCount, arrive };
}
