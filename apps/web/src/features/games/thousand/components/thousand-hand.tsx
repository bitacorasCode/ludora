'use client';

import type { ThousandCard } from '@ludora/contracts/games/thousand';
import { useTranslations } from 'next-intl';

import { Separator } from '@/components/ui';
import { cn } from '@/lib/utils';

import { arrangeHand, HAND_GROUP_KIND } from '../hand-order';
import { HandCard } from './hand-card';

type ThousandHandProps = {
  cards: ThousandCard[];
  selectedIds: ReadonlySet<string>;
  /** Cards from the viewer's latest draw, marked while they are still playing that turn. */
  newCardIds: ReadonlySet<string>;
  isSelectable: boolean;
  onToggle: (cardId: string) => void;
};

// Cards of the same rank overlap and leave their corner visible.
const GROUPED_CARD_OVERLAP_CLASSES = '-ms-8 sm:-ms-9';

export function ThousandHand({ cards, selectedIds, newCardIds, isSelectable, onToggle }: ThousandHandProps) {
  const t = useTranslations('Thousand.hand');

  return (
    <section aria-label={t('label')} className='grid min-w-0 max-w-full justify-items-center'>
      <ul role='list' className='flex flex-wrap justify-center gap-x-3 gap-y-4 pt-3'>
        {arrangeHand(cards).map(({ key, kind, cards: group }) => {
          // Red aces and jokers sit apart from the rest of the hand and from each other.
          const isWildcardGroup = kind !== HAND_GROUP_KIND.natural;

          return (
            <li key={key} className={cn(isWildcardGroup && 'flex gap-3')}>
              {isWildcardGroup && <Separator orientation='vertical' />}
              <ul role='list' aria-label={isWildcardGroup ? t(`groups.${kind}`) : undefined} className='flex'>
                {group.map((card, index) => (
                  <li key={card.id} className={cn('relative', index > 0 && GROUPED_CARD_OVERLAP_CLASSES)}>
                    <HandCard card={card} isNew={newCardIds.has(card.id)} isSelectable={isSelectable}
                      isSelected={selectedIds.has(card.id)} onToggle={onToggle} />
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
