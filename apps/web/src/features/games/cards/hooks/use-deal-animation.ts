'use client';

import { useCallback, useEffect, useReducer, useState } from 'react';

import { DEAL_INTERVAL_MS, prefersReducedMotion } from '../deal-motion';
import { INITIAL_DEAL, reduceDeal } from './deal-animation-reducer';

export type DealFlight = { index: number; memberId: string };

type DealAnimationOptions = {
  /** Member IDs in the order they receive cards, one card at a time. */
  dealingOrder: readonly string[];
  cardsPerHand: number;
  /** True once the server has dealt the hands. */
  isDealt: boolean;
};

/**
 * Replays the deal when this page sees the hands get dealt. Pages opened after
 * the deal show the dealt hands immediately.
 */
export function useDealAnimation({ dealingOrder, cardsPerHand, isDealt }: DealAnimationOptions) {
  const [dealtBeforeMount] = useState(isDealt);
  const [{ launched, arrived, skipped }, dispatch] = useReducer(reduceDeal, INITIAL_DEAL);
  const seatCount = dealingOrder.length;
  const total = cardsPerHand * seatCount;
  const isDealing = !dealtBeforeMount && !skipped && isDealt && arrived.size < total;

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
