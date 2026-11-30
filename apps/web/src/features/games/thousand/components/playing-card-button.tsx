import type { ThousandCard } from '@ludora/contracts/games/thousand';
import type { ComponentProps } from 'react';

import { cn } from '@/lib/utils';

import { PlayingCard } from './playing-card';

type PlayingCardButtonProps = Omit<ComponentProps<'button'>, 'type' | 'children' | 'aria-pressed'> & {
  card: ThousandCard;
  label: string;
  /** Makes the card a toggle that lifts on hover and stays raised while selected. */
  isSelected?: boolean;
};

/** A card face the viewer can press, such as to select it or to move it back to the hand. */
export function PlayingCardButton({ card, label, isSelected, className, ...props }: PlayingCardButtonProps) {
  const isToggle = isSelected !== undefined;

  return (
    <button type='button' aria-pressed={isSelected} {...props} className={cn(
      'block rounded-lg focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
      isToggle && 'transition-transform hover:-translate-y-1 motion-reduce:transition-none',
      isSelected && '-translate-y-3 ring-2 ring-primary hover:-translate-y-3',
      className,
    )}>
      <PlayingCard card={card} label={label} />
    </button>
  );
}
