'use client';

import type { ThousandCard } from '@ludora/contracts/games/thousand';
import { useTranslations } from 'next-intl';
import { useCallback } from 'react';

/** Spoken name of a card, such as "Ace of hearts". */
export function useCardLabel() {
  const t = useTranslations('Thousand.cards');

  return useCallback((card: ThousandCard) => card.suit === null
    ? t('joker')
    : t('label', { rank: t(`ranks.${card.rank}`), suit: t(`suits.${card.suit}`) }), [t]);
}
