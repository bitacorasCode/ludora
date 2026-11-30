'use client';

import { THOUSAND_HAND_SIZE, THOUSAND_MATCH_PHASE, type ThousandMatchView } from '@ludora/contracts/games/thousand';
import { useCallback, useEffect, useReducer, useState } from 'react';

import { DEAL_INTERVAL_MS, prefersReducedMotion } from '../deal-motion';
import { INITIAL_DEAL, reduceDeal } from './deal-animation-reducer';

export type DealFlight = { index: number; memberId: string };

// The server deals one card at a time, starting with the first player.
function getDealingOrder(match: ThousandMatchView) {
  const memberIds = match.players.map(({ memberId }) => memberId);
  const firstSeat = Math.max(0, memberIds.indexOf(match.firstPlayerId ?? ''));

  return [...memberIds.slice(firstSeat), ...memberIds.slice(0, firstSeat)];
}

/**
 * Replays the deal when this page sees the match move from the first-player draw
 * to play. Pages opened after the deal show the dealt hands immediately.
 */
export function useDealAnimation(match: ThousandMatchView) {
  const [dealtBeforeMount] = useState(match.firstPlayerId !== null);
  const [{ launched, arrived, skipped }, dispatch] = useReducer(reduceDeal, INITIAL_DEAL);
  const dealingOrder = getDealingOrder(match);
  const seatCount = dealingOrder.length;
  const total = THOUSAND_HAND_SIZE * seatCount;
  const isDealing = !dealtBeforeMount && !skipped && match.phase === THOUSAND_MATCH_PHASE.playing && arrived.size < total;

  useEffect(() => {
    if (!isDealing) return;

    if (prefersReducedMotion()) {
      const skip = window.setTimeout(() => dispatch({ type: 'skip' }));
      return () => window.clearTimeout(skip);
    }

    const timer = window.setInterval(() => dispatch({ type: 'launch', total }), DEAL_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [isDealing, total]);

  const arrive = useCallback((index: number) => dispatch({ type: 'arrive', index }), []);
  const dealtByMember = new Map<string, number>();
  const flights: DealFlight[] = [];

  if (isDealing) {
    for (let index = 0; index < launched; index += 1) {
      const memberId = dealingOrder[index % seatCount];

      if (arrived.has(index)) {
        dealtByMember.set(memberId, (dealtByMember.get(memberId) ?? 0) + 1);
      } else {
        flights.push({ index, memberId });
      }
    }
  }

  /** Cards that reached this seat so far, or null when no deal is playing. */
  function getDealtCount(memberId: string) {
    return isDealing ? dealtByMember.get(memberId) ?? 0 : null;
  }

  return { isDealing, flights, undealtCount: isDealing ? total - launched : 0, getDealtCount, arrive };
}
