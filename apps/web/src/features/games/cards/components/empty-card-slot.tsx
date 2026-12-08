import { cn } from '@/lib/utils';

import { CARD_SIZE_CLASSES, type CardFaceSize } from '../card-styles';

export function EmptyCardSlot({ size = 'md', className }: { size?: CardFaceSize; className?: string }) {
  return (
    <span aria-hidden className={cn('block border-2 border-dashed border-border', CARD_SIZE_CLASSES[size], className)} />
  );
}
