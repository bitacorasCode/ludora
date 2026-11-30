import { cn } from '@/lib/utils';

import { CardBack } from './card-back';

// Overlapping backs; each extra card adds a sliver to the fan.
const FANNED_BACK_OVERLAP_CLASSES = '-ms-3.5';

/** Another player's hand seen from behind. The count is announced separately. */
export function HiddenHand({ count }: { count: number }) {
  return (
    <span aria-hidden className='flex max-w-full overflow-hidden px-0.5'>
      {Array.from({ length: count }, (_, index) => (
        <CardBack key={index} size='xs' className={cn(index > 0 && FANNED_BACK_OVERLAP_CLASSES)} />
      ))}
    </span>
  );
}
