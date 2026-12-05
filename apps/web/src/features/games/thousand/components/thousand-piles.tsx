import { THOUSAND_DRAW_SOURCE, type ThousandCard, type ThousandDrawSource } from '@ludora/contracts/games/thousand';
import { useTranslations } from 'next-intl';

import { Card, CardContent } from '@/components/ui';

import { CardBack } from '../../cards/components/card-back';
import { CardStack } from '../../cards/components/card-stack';
import { EmptyCardSlot } from '../../cards/components/empty-card-slot';
import { EnglishCardFace } from '../../cards/english/components/english-card-face';
import { useEnglishCardLabel } from '../../cards/english/hooks/use-english-card-label';
import { ThousandPile } from './thousand-pile';


type ThousandPilesProps = {
  stockCount: number;
  discardPile: ThousandCard[];
  canDraw: boolean;
  isSubmitting: boolean;
  /** The pile the viewer is drawing from while the request runs. */
  pendingSource: ThousandDrawSource | null;
  onDraw: (source: ThousandDrawSource) => void;
};

/** The face-down stock and the face-up discard pile, which is always taken whole. */
export function ThousandPiles({ stockCount, discardPile, canDraw, isSubmitting, pendingSource, onDraw }: ThousandPilesProps) {
  const t = useTranslations('Thousand.piles');
  const { getCardLabel } = useEnglishCardLabel();
  const discardCount = discardPile.length;
  const topDiscard = discardPile.at(-1);

  return (
    <Card size='sm' className='justify-self-center'>
      <CardContent>
        {/* Both piles share two rows, so the labels line up however tall each pile grows. */}
        <section aria-label={t('label')} className='grid grid-cols-[auto_auto] grid-rows-[auto_auto] justify-center gap-x-8'>
          <ThousandPile isDealSource name={t('stock')} count={stockCount} countLabel={t('cardCount', { count: stockCount })}
            actionLabel={t('drawStockShort')} actionDescription={t('drawStock')}
            canDraw={canDraw} isPending={pendingSource === THOUSAND_DRAW_SOURCE.stock}
            disabled={isSubmitting || stockCount === 0} onDraw={() => onDraw(THOUSAND_DRAW_SOURCE.stock)}>
            {stockCount > 0
              ? <CardStack count={stockCount} variant='back' top={<CardBack />} />
              : <EmptyCardSlot />}
          </ThousandPile>
          <ThousandPile name={t('discardPile')} count={discardCount} countLabel={t('cardCount', { count: discardCount })}
            actionLabel={t('takeDiscardPileShort')} actionDescription={t('takeDiscardPile')}
            canDraw={canDraw} isPending={pendingSource === THOUSAND_DRAW_SOURCE.discardPile}
            disabled={isSubmitting || discardCount === 0} onDraw={() => onDraw(THOUSAND_DRAW_SOURCE.discardPile)}>
            {topDiscard
              ? (
                <CardStack count={discardCount} variant='face'
                  top={<EnglishCardFace card={topDiscard} label={t('topDiscard', { card: getCardLabel(topDiscard) })} />} />
              )
              : <EmptyCardSlot />}
          </ThousandPile>
        </section>
      </CardContent>
    </Card>
  );
}
