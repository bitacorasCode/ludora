import { cn } from '@/lib/utils';

import { PLAYING_CARD_SIZE_CLASSES } from './playing-card';

/** A card-sized outline for an empty pile or an unfilled place on the table. */
export function EmptyCardSlot({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn('block border-2 border-dashed border-border', PLAYING_CARD_SIZE_CLASSES.md, className)} />
  );
}
