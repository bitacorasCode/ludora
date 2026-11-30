'use client';

import type { MilCard } from '@ludora/contracts/games/mil';
import { useTranslations } from 'next-intl';
import { useCallback } from 'react';

/** Spoken name of a card, such as "Ace of hearts". */
export function useCardLabel() {
  const t = useTranslations('Mil.cards');

  return useCallback((card: MilCard) => card.suit === null
    ? t('joker')
    : t('label', { rank: t(`ranks.${card.rank}`), suit: t(`suits.${card.suit}`) }), [t]);
}
