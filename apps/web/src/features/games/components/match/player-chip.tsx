import { cva, type VariantProps } from 'class-variance-authority';
import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

const playerChipVariants = cva(
  'flex min-w-0 max-w-full items-center gap-1.5 rounded-full border border-border bg-card',
  {
    variants: {
      size: {
        default: 'px-3 py-1.5 text-sm',
        compact: 'px-2 py-2 text-xs sm:gap-2 sm:px-3 sm:text-sm',
      },
    },
    defaultVariants: {
      size: 'default',
    },
  },
);

type PlayerChipProps = VariantProps<typeof playerChipVariants> & {
  name: string;
  /** Highlights the player whose turn it is. */
  isActive?: boolean;
  /** Shown before the name, such as the player's color. */
  marker?: ReactNode;
  /** Shown after the name, such as turn or dealer badges. */
  children?: ReactNode;
  className?: string;
};

/** A player's name at the match table. */
export function PlayerChip({ name, isActive = false, marker, size, children, className }: PlayerChipProps) {
  return (
    <div className={cn(playerChipVariants({ size }), isActive && 'border-primary ring-2 ring-primary/30', className)}>
      {marker}
      <span className='truncate font-medium' title={name}>{name}</span>
      {children}
    </div>
  );
}
