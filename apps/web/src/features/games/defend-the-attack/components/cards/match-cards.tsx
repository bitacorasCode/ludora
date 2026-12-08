import type { TerritoryDeckCardId } from '@ludora/contracts/games/defend-the-attack';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { ContentDialog, ContentDialogClose } from '@/components/overlays';
import { Button } from '@/components/ui';
import { CardBack } from '@/features/games/cards/components/card-back';
import { cn } from '@/lib/utils';

import { type CardExchangeOptions, MatchCardHand } from './match-card-hand';
import { MatchTerritoryCard } from './match-territory-card';

/** `fromName` is the eliminated player the cards came from, or null for a card drawn from the stock. */
export type ReceivedCardsView = { cards: readonly TerritoryDeckCardId[]; fromName: string | null };

type MatchCardsProps = {
  hand: readonly TerritoryDeckCardId[];
  stockCount: number;
  received: ReceivedCardsView | null;
  onDismissReceived: () => void;
  exchange: CardExchangeOptions | null;
};

/** The same dialog opens on its own to show cards the viewer just received. */
export function MatchCards({ hand, stockCount, received, onDismissReceived, exchange }: MatchCardsProps) {
  const t = useTranslations('DefendTheAttack.cards');
  const actions = useTranslations('Common.actions');
  const [open, setOpen] = useState(false);

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen && received) onDismissReceived();
    setOpen(nextOpen);
  }

  const trigger = (
    <Button type='button' variant='secondary' size='sm'>
      <CardBack size='xs' className='h-5 w-3.5' />
      {t('handCount', { count: hand.length })}
    </Button>
  );

  if (!received) {
    return (
      <ContentDialog open={open} onOpenChange={handleOpenChange} title={t('title')}
        description={t('stockCount', { count: stockCount })} trigger={trigger} className='max-w-xl gap-4'>
        <MatchCardHand hand={hand} exchange={exchange} onExchanged={() => setOpen(false)} />
      </ContentDialog>
    );
  }

  const isSingle = received.cards.length === 1;
  const title = received.fromName === null
    ? t('drawn')
    : t('captured', { count: received.cards.length, name: received.fromName });

  return (
    <ContentDialog open onOpenChange={handleOpenChange} title={title} description={t('stockCount', { count: stockCount })}
      trigger={trigger} className={isSingle ? 'max-w-sm gap-4' : 'max-w-xl gap-4'}>
      <ul role='list' className={cn('grid gap-3', isSingle ? 'w-36 max-w-full justify-self-center' : 'grid-cols-2 sm:grid-cols-3')}>
        {received.cards.map((card) => <li key={card}><MatchTerritoryCard card={card} /></li>)}
      </ul>
      <ContentDialogClose asChild>
        <Button type='button' className='justify-self-end'>{actions('close')}</Button>
      </ContentDialogClose>
    </ContentDialog>
  );
}
