import type { ReactNode } from 'react';

import { Badge, Spinner } from '@/components/ui';
import { cn } from '@/lib/utils';

type ThousandPileProps = {
  name: string;
  count: number;
  /** Spoken count, such as "12 cards". */
  countLabel: string;
  /** Short verb under the pile while the viewer can draw from it. */
  actionLabel: string;
  /** Full description of the draw for assistive technology. */
  actionDescription: string;
  canDraw: boolean;
  isPending: boolean;
  disabled: boolean;
  onDraw: () => void;
  /** Marks the pile the deal animation throws cards from. */
  isDealSource?: boolean;
  /** The pile itself. */
  children: ReactNode;
};

/**
 * One pile with its card count. While the viewer can draw, the whole pile is the button.
 * It spans two rows of the parent grid, the pile and its label, so neighboring piles line up.
 */
export function ThousandPile({
  name, count, countLabel, actionLabel, actionDescription, canDraw, isPending, disabled, onDraw, isDealSource = false,
  children,
}: ThousandPileProps) {
  const content = (
    <>
      <span data-card-deal-source={isDealSource || undefined} className='relative block'>
        {children}
        <Badge variant='secondary' aria-hidden className='absolute -top-2 -right-3 tabular-nums shadow-sm'>{count}</Badge>
      </span>
      <span aria-hidden className={cn(
        'flex items-center gap-1 text-xs',
        canDraw ? 'font-medium text-primary' : 'text-muted-foreground',
      )}>
        {isPending && <Spinner role='presentation' aria-label={undefined} className='size-3 motion-reduce:animate-none' />}
        {canDraw ? actionLabel : name}
      </span>
    </>
  );
  const pileClasses = 'row-span-2 grid grid-rows-subgrid items-start justify-items-center gap-y-1.5 rounded-xl p-1.5';

  if (!canDraw) {
    return <div role='group' aria-label={`${name}, ${countLabel}`} className={pileClasses}>{content}</div>;
  }

  return (
    <button type='button' disabled={disabled || isPending} aria-busy={isPending} onClick={onDraw}
      aria-label={`${actionDescription}. ${name}, ${countLabel}`}
      className={cn(
        pileClasses,
        'ring-2 ring-primary/40 transition-colors hover:bg-primary-soft focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none disabled:opacity-50',
      )}>
      {content}
    </button>
  );
}
