import { cn } from '@/lib/utils';

import { CARD_SIZE_CLASSES, type CardSize } from '../card-styles';

const CARD_BACK_BORDER_CLASSES = {
  xs: 'border',
  sm: 'border-2',
  md: 'border-4',
} as const satisfies Record<CardSize, string>;

/** The back shared by every deck. */
export function CardBack({ size = 'md', className }: { size?: CardSize; className?: string }) {
  return (
    <span aria-hidden className={cn(
      'inline-flex shrink-0 border-white bg-primary bg-[repeating-linear-gradient(45deg,transparent_0_4px,rgb(255_255_255/0.18)_4px_8px)] shadow-sm',
      CARD_SIZE_CLASSES[size],
      CARD_BACK_BORDER_CLASSES[size],
      className,
    )} />
  );
}
