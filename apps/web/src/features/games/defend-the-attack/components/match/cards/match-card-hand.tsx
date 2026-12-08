import { isValidTerritoryCardSet, TERRITORY_CARD_SET_SIZE, type TerritoryDeckCardId } from '@ludora/contracts/games/defend-the-attack';
import { type BoardTerritory,getCardExchangeTerritoryBonuses } from '@ludora/contracts/games/defend-the-attack';
import { useTranslations } from 'next-intl';

import { ActionButton } from '@/components/buttons';
import { CardButton } from '@/features/games/cards/components/card-button';
import { useCardSelection } from '@/features/games/cards/hooks/use-card-selection';
import { cn } from '@/lib/utils';

import { useTerritoryName } from '../../../hooks/use-territory-name';
import type { BoardArtwork } from '../../map/board-map-config';
import { MatchTerritoryCard } from './match-territory-card';

export type CardExchangeOptions = {
  armies: number;
  isPending: boolean;
  memberId: string;
  territories: readonly BoardTerritory[];
  submit: (cards: readonly TerritoryDeckCardId[], onExchanged: () => void) => void;
};

type MatchCardHandProps = {
  hand: readonly TerritoryDeckCardId[];
  artwork: BoardArtwork['territories'];
  exchange: CardExchangeOptions | null;
  onExchanged: () => void;
};

export function MatchCardHand({ hand, artwork, exchange, onExchanged }: MatchCardHandProps) {
  const cards = useTranslations('DefendTheAttack.cards');
  const t = useTranslations('DefendTheAttack.cardExchange');
  const territoryName = useTerritoryName();
  const selection = useCardSelection(hand.map((id) => ({ id })));
  const selected = selection.selected.map(({ id }) => id);
  const selectionFull = selected.length === TERRITORY_CARD_SET_SIZE;
  const validSet = selectionFull && isValidTerritoryCardSet(selected);
  const bonuses = validSet && exchange ? getCardExchangeTerritoryBonuses(selected, exchange.territories, exchange.memberId) : [];

  function confirmExchange() {
    if (!exchange || !validSet) return;

    exchange.submit(selected, onExchanged);
  }

  if (!hand.length) return <p className='text-sm text-muted-foreground'>{cards('empty')}</p>;

  return (
    <div className='grid gap-4'>
      {exchange && <p className='text-sm text-muted-foreground'>{t('selectCards')}</p>}
      <ul role='list' className={cn('grid grid-cols-2 gap-3 sm:grid-cols-4', exchange && 'max-h-[45dvh] overflow-y-auto px-1 pt-4 pb-1')}>
        {hand.map((card) => {
          const face = <MatchTerritoryCard card={card} artwork={artwork} />;
          const isSelected = selection.selectedSet.has(card);
          return (
            <li key={card}>
              {exchange ? (
                <CardButton className='w-full disabled:cursor-default disabled:opacity-60' isSelected={isSelected}
                  disabled={exchange.isPending || (selectionFull && !isSelected)} onClick={() => selection.toggle(card)}>
                  {face}
                </CardButton>
              ) : face}
            </li>
          );
        })}
      </ul>
      {exchange && (
        <div className='grid gap-3'>
          <div aria-live='polite' className='space-y-2 rounded-lg bg-muted p-3 text-sm'>
            <p className='font-semibold'>{t('reward', { armies: exchange.armies })}</p>
            {selectionFull && !validSet && <p className='text-destructive'>{t('invalidSelection')}</p>}
            {bonuses.length > 0 && (
              <div>
                <p className='font-medium'>{t('automatic')}</p>
                <ul role='list' className='flex flex-wrap gap-x-3 gap-y-1 text-muted-foreground'>
                  {bonuses.map(({ territoryId, armies }) => (
                    <li key={territoryId}>{t('territoryBonus', { territory: territoryName(territoryId), armies })}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          <ActionButton className='justify-self-end' isPending={exchange.isPending} disabled={!validSet}
            pendingText={t('confirming')} onClick={confirmExchange}>
            {t('confirm')}
          </ActionButton>
        </div>
      )}
    </div>
  );
}
