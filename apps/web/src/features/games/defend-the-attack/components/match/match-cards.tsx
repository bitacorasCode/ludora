import type { TerritoryDeckCardId } from '@ludora/contracts/cards/territory';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { ContentDialog, ContentDialogClose } from '@/components/overlays';
import { Button } from '@/components/ui';
import { CardBack } from '@/features/games/cards/components/card-back';

import type { BoardArtwork } from '../map/board-map-config';
import { MatchTerritoryCard } from './match-territory-card';

type MatchCardsProps = {
  hand: readonly TerritoryDeckCardId[];
  stockCount: number;
  artwork: BoardArtwork['territories'];
  drawnCard: TerritoryDeckCardId | null;
  onDismissDraw: () => void;
};

export function MatchCards({ hand, stockCount, artwork, drawnCard, onDismissDraw }: MatchCardsProps) {
  const t = useTranslations('DefendTheAttack.cards');
  const actions = useTranslations('Common.actions');
  const [open, setOpen] = useState(false);

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen && drawnCard) onDismissDraw();
    setOpen(nextOpen);
  }

  const trigger = (
    <Button type='button' variant='secondary' size='sm'>
      <CardBack size='xs' className='h-5 w-3.5' />
      {t('handCount', { count: hand.length })}
    </Button>
  );

  const handContents = hand.length ? (
    <ul role='list' className='grid grid-cols-2 gap-3 sm:grid-cols-4'>
      {hand.map((card) => <li key={card}><MatchTerritoryCard card={card} artwork={artwork} /></li>)}
    </ul>
  ) : <p className='text-sm text-muted-foreground'>{t('empty')}</p>;
  const drawContents = drawnCard && (
    <>
      <div className='w-36 max-w-full justify-self-center'><MatchTerritoryCard card={drawnCard} artwork={artwork} /></div>
      <ContentDialogClose asChild>
        <Button type='button' className='justify-self-end'>{actions('close')}</Button>
      </ContentDialogClose>
    </>
  );

  return (
    <ContentDialog open={open || Boolean(drawnCard)} onOpenChange={handleOpenChange} title={t(drawnCard ? 'drawn' : 'title')}
      description={t('stockCount', { count: stockCount })} trigger={trigger}
      className={drawnCard ? 'max-w-sm gap-4' : 'max-w-xl gap-4'}>
      {drawnCard ? drawContents : handContents}
    </ContentDialog>
  );
}
