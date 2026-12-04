import { cn } from '@/lib/utils';

import { CARD_SIZE_CLASSES, type CardFaceSize } from '../card-styles';

/** A card-sized outline for an empty pile or an unfilled place on the table. */
export function EmptyCardSlot({ size = 'md', className }: { size?: CardFaceSize; className?: string }) {
  return (
    <span aria-hidden className={cn('block border-2 border-dashed border-border', CARD_SIZE_CLASSES[size], className)} />
  );
}
