import { isTerritoryCard, TERRITORY_CARD_SYMBOL, TERRITORY_CARD_SYMBOLS, type TerritoryDeckCardId } from '@ludora/contracts/cards/territory';
import { useFormatter, useTranslations } from 'next-intl';
import { useState } from 'react';

import { ContentDialog } from '@/components/overlays';
import { Button } from '@/components/ui';
import { CardBack } from '@/features/games/cards/components/card-back';
import { TerritoryCardFace } from '@/features/games/cards/territory/components/territory-card-face';

import type { BoardArtwork } from '../map/board-map-config';

const WILD_SYMBOLS = Object.values(TERRITORY_CARD_SYMBOL);

type MatchCardsProps = {
  hand: readonly TerritoryDeckCardId[];
  stockCount: number;
  artwork: BoardArtwork['territories'];
};

export function MatchCards({ hand, stockCount, artwork }: MatchCardsProps) {
  const t = useTranslations('DefendTheAttack.cards');
  const territoryName = useTranslations('DefendTheAttack.territories');
  const format = useFormatter();
  const [open, setOpen] = useState(false);

  function renderCard(cardId: TerritoryDeckCardId) {
    const territory = isTerritoryCard(cardId) ? cardId : null;
    const name = territory ? territoryName(territory).replaceAll('\n', ' ') : t('wild');
    const symbols = territory ? [TERRITORY_CARD_SYMBOLS[territory]] : WILD_SYMBOLS;
    const label = t('faceLabel', { name, symbols: format.list(symbols.map((symbol) => t(`symbols.${symbol}`))) });

    return <TerritoryCardFace name={name} label={label} symbols={symbols} outline={territory ? artwork[territory] : undefined} />;
  }

  const trigger = (
    <Button type='button' variant='secondary' size='sm'>
      <CardBack size='xs' className='h-5 w-3.5' />
      {t('handCount', { count: hand.length })}
    </Button>
  );

  return (
    <ContentDialog open={open} onOpenChange={setOpen} title={t('title')}
      description={t('stockCount', { count: stockCount })} trigger={trigger} className='max-w-xl gap-4'>
      {hand.length ? (
        <ul role='list' className='grid grid-cols-2 gap-3 sm:grid-cols-4'>
          {hand.map((cardId) => <li key={cardId}>{renderCard(cardId)}</li>)}
        </ul>
      ) : (
        <p className='text-sm text-muted-foreground'>{t('empty')}</p>
      )}
    </ContentDialog>
  );
}
