import { THOUSAND_DRAW_SOURCE, type ThousandCard, type ThousandDrawSource } from '@ludora/contracts/games/thousand';
import { useTranslations } from 'next-intl';

import { Button } from '@/components/ui';
import { cn } from '@/lib/utils';

import { useCardLabel } from '../hooks/use-card-label';
import { CardStack } from './card-stack';
import { PLAYING_CARD_SIZE_CLASSES, PlayingCard, PlayingCardBack } from './playing-card';

type ThousandPilesProps = {
  stockCount: number;
  discardPile: ThousandCard[];
  canDraw: boolean;
  isSubmitting: boolean;
  onDraw: (source: ThousandDrawSource) => void;
};

const PILE_COLUMN_CLASSES = 'row-span-4 grid grid-rows-subgrid items-start justify-items-center';
const EMPTY_PILE_CLASSES = cn('block border-2 border-dashed border-border', PLAYING_CARD_SIZE_CLASSES.md);

/** The face-down stock and the face-up discard pile, which is always taken whole. */
export function ThousandPiles({ stockCount, discardPile, canDraw, isSubmitting, onDraw }: ThousandPilesProps) {
  const t = useTranslations('Thousand.piles');
  const getCardLabel = useCardLabel();
  const discardCount = discardPile.length;
  const topDiscard = discardPile.at(-1);

  return (
    // Both piles share rows, so titles, stacks, counts, and buttons line up whatever the pile height.
    <section aria-label={t('label')} className='grid grid-cols-[auto_auto] justify-center gap-x-10 gap-y-2'>
      <div className={PILE_COLUMN_CLASSES}>
        <h3 className='text-sm font-medium'>{t('stock')}</h3>
        <div data-thousand-deal-source>
          {stockCount > 0
            ? <CardStack count={stockCount} variant='back' top={<PlayingCardBack />} />
            : <span className={EMPTY_PILE_CLASSES} />}
        </div>
        <p className='text-xs text-muted-foreground'>{t('cardCount', { count: stockCount })}</p>
        {canDraw && (
          <Button type='button' size='sm' disabled={isSubmitting || stockCount === 0}
            onClick={() => onDraw(THOUSAND_DRAW_SOURCE.stock)}>
            {t('drawStock')}
          </Button>
        )}
      </div>
      <div className={PILE_COLUMN_CLASSES}>
        <h3 className='text-sm font-medium'>{t('discardPile')}</h3>
        {topDiscard
          ? (
            <CardStack count={discardCount} variant='face'
              top={<PlayingCard card={topDiscard} label={t('topDiscard', { card: getCardLabel(topDiscard) })} />} />
          )
          : <span className={EMPTY_PILE_CLASSES} />}
        <p className='text-xs text-muted-foreground'>{t('cardCount', { count: discardCount })}</p>
        {canDraw && (
          <Button type='button' size='sm' variant='outline' disabled={isSubmitting || discardCount === 0}
            onClick={() => onDraw(THOUSAND_DRAW_SOURCE.discardPile)}>
            {t('takeDiscardPile')}
          </Button>
        )}
      </div>
    </section>
  );
}
