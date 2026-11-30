import { THOUSAND_DRAW_SOURCE, type ThousandCard, type ThousandDrawSource } from '@ludora/contracts/games/thousand';
import { useTranslations } from 'next-intl';

import { ActionButton } from '@/components/buttons';
import { Caption, SubsectionTitle } from '@/components/typography';

import { CardBack } from '../../cards/components/card-back';
import { CardStack } from '../../cards/components/card-stack';
import { EmptyCardSlot } from '../../cards/components/empty-card-slot';
import { EnglishCardFace } from '../../cards/english/components/english-card-face';
import { useEnglishCardLabel } from '../../cards/english/hooks/use-english-card-label';

type ThousandPilesProps = {
  stockCount: number;
  discardPile: ThousandCard[];
  canDraw: boolean;
  isSubmitting: boolean;
  /** The pile the viewer is drawing from while the request runs. */
  pendingSource: ThousandDrawSource | null;
  onDraw: (source: ThousandDrawSource) => void;
};

const PILE_COLUMN_CLASSES = 'row-span-4 grid grid-rows-subgrid items-start justify-items-center';
const PILE_TITLE_CLASSES = 'text-sm font-medium';

/** The face-down stock and the face-up discard pile, which is always taken whole. */
export function ThousandPiles({ stockCount, discardPile, canDraw, isSubmitting, pendingSource, onDraw }: ThousandPilesProps) {
  const t = useTranslations('Thousand.piles');
  const { getCardLabel } = useEnglishCardLabel();
  const discardCount = discardPile.length;
  const topDiscard = discardPile.at(-1);

  return (
    // Both piles share rows, so titles, stacks, counts, and buttons line up whatever the pile height.
    <section aria-label={t('label')} className='grid grid-cols-[auto_auto] justify-center gap-x-10 gap-y-2'>
      <div className={PILE_COLUMN_CLASSES}>
        <SubsectionTitle className={PILE_TITLE_CLASSES}>{t('stock')}</SubsectionTitle>
        <div data-card-deal-source>
          {stockCount > 0
            ? <CardStack count={stockCount} variant='back' top={<CardBack />} />
            : <EmptyCardSlot />}
        </div>
        <Caption>{t('cardCount', { count: stockCount })}</Caption>
        {canDraw && (
          <ActionButton size='sm' isPending={pendingSource === THOUSAND_DRAW_SOURCE.stock}
            disabled={isSubmitting || stockCount === 0} onClick={() => onDraw(THOUSAND_DRAW_SOURCE.stock)}>
            {t('drawStock')}
          </ActionButton>
        )}
      </div>
      <div className={PILE_COLUMN_CLASSES}>
        <SubsectionTitle className={PILE_TITLE_CLASSES}>{t('discardPile')}</SubsectionTitle>
        {topDiscard
          ? (
            <CardStack count={discardCount} variant='face'
              top={<EnglishCardFace card={topDiscard} label={t('topDiscard', { card: getCardLabel(topDiscard) })} />} />
          )
          : <EmptyCardSlot />}
        <Caption>{t('cardCount', { count: discardCount })}</Caption>
        {canDraw && (
          <ActionButton size='sm' variant='outline' isPending={pendingSource === THOUSAND_DRAW_SOURCE.discardPile}
            disabled={isSubmitting || discardCount === 0} onClick={() => onDraw(THOUSAND_DRAW_SOURCE.discardPile)}>
            {t('takeDiscardPile')}
          </ActionButton>
        )}
      </div>
    </section>
  );
}
