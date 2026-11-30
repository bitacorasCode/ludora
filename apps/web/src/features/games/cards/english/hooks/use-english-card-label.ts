'use client';

import { type EnglishCard, type EnglishRank, isEnglishJoker } from '@ludora/contracts/cards/english';
import { useTranslations } from 'next-intl';
import { useCallback } from 'react';

/** Spoken names for English cards, such as "Ace of hearts", and for their ranks. */
export function useEnglishCardLabel() {
  const t = useTranslations('Cards.english');

  const getRankLabel = useCallback((rank: EnglishRank) => t(`ranks.${rank}`), [t]);
  const getCardLabel = useCallback((card: EnglishCard) => isEnglishJoker(card)
    ? t('joker')
    : t('label', { rank: t(`ranks.${card.rank}`), suit: t(`suits.${card.suit}`) }), [t]);

  return { getCardLabel, getRankLabel };
}
