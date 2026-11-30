import type { ComponentProps } from 'react';

import { cn } from '@/lib/utils';

type CardButtonProps = Omit<ComponentProps<'button'>, 'type' | 'aria-pressed'> & {
  /** Makes the card a toggle that lifts on hover and stays raised while selected. */
  isSelected?: boolean;
};

/** Makes a card face pressable, such as to select it or to move it back to the hand. */
export function CardButton({ isSelected, className, ...props }: CardButtonProps) {
  const isToggle = isSelected !== undefined;

  return (
    <button type='button' aria-pressed={isSelected} {...props} className={cn(
      'block rounded-lg focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
      isToggle && 'transition-transform hover:-translate-y-1 motion-reduce:transition-none',
      isSelected && '-translate-y-3 ring-2 ring-primary hover:-translate-y-3',
      className,
    )} />
  );
}
