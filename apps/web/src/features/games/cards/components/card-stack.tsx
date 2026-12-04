import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

import { CARD_PAPER_CLASSES, CARD_SIZE_CLASSES, type CardFaceSize } from '../card-styles';
import { CardBack } from './card-back';

// One visible edge for every few cards, so a fuller pile looks taller.
const CARDS_PER_STACK_LAYER = 6;
const MAX_STACK_LAYERS = 6;
const STACK_LAYER_OFFSET_PX = 2;

type CardStackProps = {
  count: number;
  /** Whether the cards underneath show their backs (stock) or plain faces (discard pile). */
  variant: 'back' | 'face';
  top: ReactNode;
  /** Must match the size of the top card. */
  size?: CardFaceSize;
  className?: string;
};

/** Draws a pile: the top card plus offset edges whose number grows with the pile. */
export function CardStack({ count, variant, top, size = 'md', className }: CardStackProps) {
  const layers = Math.min(MAX_STACK_LAYERS, Math.ceil(Math.max(0, count - 1) / CARDS_PER_STACK_LAYER));
  const depthPx = layers * STACK_LAYER_OFFSET_PX;

  return (
    <div className={cn('relative', className)} style={{ marginInlineEnd: depthPx, marginBlockEnd: depthPx }}>
      {Array.from({ length: layers }, (_, index) => {
        const offsetPx = (layers - index) * STACK_LAYER_OFFSET_PX;

        return (
          <span key={index} aria-hidden className='absolute inset-0'
            style={{ transform: `translate(${offsetPx}px, ${offsetPx}px)` }}>
            {variant === 'back'
              ? <CardBack size={size} />
              : <span className={cn('block', CARD_PAPER_CLASSES, CARD_SIZE_CLASSES[size])} />}
          </span>
        );
      })}
      <div className='relative'>{top}</div>
    </div>
  );
}
