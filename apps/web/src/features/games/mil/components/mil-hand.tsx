'use client';

import type { MilCard } from '@ludora/contracts/games/mil';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { Button } from '@/components/ui';
import { cn } from '@/lib/utils';

import { arrangeHand, HAND_GROUP_KIND } from '../hand-order';
import { useCardLabel } from '../hooks/use-card-label';
import { PlayingCard } from './playing-card';

type MilHandProps = {
  cards: MilCard[];
  /** Cards from the viewer's latest draw, marked while they choose a discard. */
  drawnCardIds: string[];
  canDiscard: boolean;
  isSubmitting: boolean;
  onDiscard: (cardId: string) => void;
};

// Cards of the same rank overlap and leave their corner visible.
const GROUPED_CARD_OVERLAP_CLASSES = '-ms-8 sm:-ms-9';
// Red aces and jokers sit apart from the rest of the hand and from each other.
const WILDCARD_GROUP_DIVIDER_CLASSES = 'border-s-2 border-dashed border-border ps-3';

export function MilHand({ cards, drawnCardIds, canDiscard, isSubmitting, onDiscard }: MilHandProps) {
  const t = useTranslations('Mil.hand');
  const getCardLabel = useCardLabel();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = canDiscard ? cards.find((card) => card.id === selectedId) : undefined;
  const newCardIds = new Set(canDiscard ? drawnCardIds : []);

  function discardSelected() {
    if (!selected) return;

    onDiscard(selected.id);
    setSelectedId(null);
  }

  function renderCard(card: MilCard) {
    const isNew = newCardIds.has(card.id);
    const label = isNew ? t('newCard', { card: getCardLabel(card) }) : getCardLabel(card);
    const isSelected = card.id === selected?.id;
    const face = <PlayingCard card={card} label={label} />;

    return (
      <>
        {canDiscard
          ? (
            <button type='button' aria-pressed={isSelected} disabled={isSubmitting}
              onClick={() => setSelectedId(card.id)}
              className={cn(
                'block rounded-lg transition-transform hover:-translate-y-1 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none motion-reduce:transition-none',
                isSelected && '-translate-y-3 ring-2 ring-primary hover:-translate-y-3',
              )}>
              {face}
            </button>
          )
          : face}
        {isNew && (
          <span aria-hidden className='pointer-events-none absolute -top-2 left-0 z-10 rounded-full bg-amber-500 px-1.5 py-0.5 text-[0.625rem] font-semibold leading-none text-white shadow-sm'>
            {t('newBadge')}
          </span>
        )}
      </>
    );
  }

  return (
    <section aria-label={t('label')} className='grid min-w-0 max-w-full justify-items-center gap-3'>
      <ul role='list' className='flex flex-wrap justify-center gap-x-3 gap-y-4 pt-3'>
        {arrangeHand(cards).map(({ key, kind, cards: group }) => (
          <li key={key} className={cn(kind !== HAND_GROUP_KIND.natural && WILDCARD_GROUP_DIVIDER_CLASSES)}>
            <ul role='list' aria-label={kind === HAND_GROUP_KIND.natural ? undefined : t(`groups.${kind}`)} className='flex'>
              {group.map((card, index) => (
                <li key={card.id} className={cn('relative', index > 0 && GROUPED_CARD_OVERLAP_CLASSES)}>
                  {renderCard(card)}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
      {canDiscard && (
        <Button type='button' disabled={!selected || isSubmitting} onClick={discardSelected}>
          {isSubmitting ? t('discarding') : selected ? t('discard', { card: getCardLabel(selected) }) : t('chooseCard')}
        </Button>
      )}
    </section>
  );
}
