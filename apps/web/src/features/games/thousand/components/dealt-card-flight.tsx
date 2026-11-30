'use client';

import { type RefObject, useEffectEvent, useLayoutEffect, useRef } from 'react';

import {
  DEAL_FLIGHT_MS,
  DEAL_MAX_TILT_DEGREES,
  DEAL_SOURCE_SELECTOR,
  getDealTargetSelector,
} from '../deal-motion';
import { PlayingCardBack } from './playing-card';

const TARGET_SCALE = 0.55;
const OFF_SCREEN_TRANSFORM = 'translate(-100vw, -100vh)';

type DealtCardFlightProps = {
  index: number;
  memberId: string;
  tableRef: RefObject<HTMLElement | null>;
  onArrive: (index: number) => void;
};

function getCenter(element: Element) {
  const { left, top, width, height } = element.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2 };
}

/** One card back thrown from the stock to a seat. */
export function DealtCardFlight({ index, memberId, tableRef, onArrive }: DealtCardFlightProps) {
  const cardRef = useRef<HTMLSpanElement>(null);
  const arrive = useEffectEvent(() => onArrive(index));

  useLayoutEffect(() => {
    const card = cardRef.current;
    const table = tableRef.current;
    const source = table?.querySelector(DEAL_SOURCE_SELECTOR);
    const target = table?.querySelector(getDealTargetSelector(memberId));

    if (!card || !source || !target || typeof card.animate !== 'function') {
      arrive();
      return;
    }

    const from = getCenter(source);
    const to = getCenter(target);
    const { width, height } = card.getBoundingClientRect();
    const tilt = (Math.random() * 2 - 1) * DEAL_MAX_TILT_DEGREES;
    const animation = card.animate([
      { transform: `translate(${from.x - width / 2}px, ${from.y - height / 2}px) rotate(0deg) scale(1)` },
      { transform: `translate(${to.x - width / 2}px, ${to.y - height / 2}px) rotate(${tilt}deg) scale(${TARGET_SCALE})`, opacity: 0.6 },
    ], { duration: DEAL_FLIGHT_MS, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)', fill: 'forwards' });

    animation.onfinish = () => arrive();

    return () => {
      animation.onfinish = null;
      animation.cancel();
    };
  }, [memberId, tableRef]);

  return (
    // Starts off-screen; the animation replaces this transform on its first frame.
    <span ref={cardRef} aria-hidden className='pointer-events-none fixed top-0 left-0 z-50'
      style={{ transform: OFF_SCREEN_TRANSFORM }}>
      <PlayingCardBack />
    </span>
  );
}
