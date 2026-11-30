import { isThousandWildcard, type ThousandMeld } from '@ludora/contracts/games/thousand';
import { useTranslations } from 'next-intl';

import { ActionButton } from '@/components/buttons';
import { cn } from '@/lib/utils';

import { useCardLabel } from '../hooks/use-card-label';
import { PlayingCard } from './playing-card';

// Table groups overlap more than the hand; each card still shows its corner.
const MELD_CARD_OVERLAP_CLASSES = '-ms-10 sm:-ms-11';

type MeldGroupProps = {
  meld: ThousandMeld;
  isSubmitting: boolean;
  /** True while the viewer's cards are being added to this group. */
  isAdding: boolean;
  /** Present only when the viewer's selected cards can join this group. */
  onAdd?: () => void;
};

export function MeldGroup({ meld, isSubmitting, isAdding, onAdd }: MeldGroupProps) {
  const t = useTranslations('Thousand.melds');
  const cards = useTranslations('Thousand.cards');
  const getCardLabel = useCardLabel();
  // Every group has at least two natural cards, which give its rank.
  const natural = meld.cards.find((card) => !isThousandWildcard(card));
  const rank = natural ? cards(`ranks.${natural.rank}`) : undefined;

  return (
    <div className='grid justify-items-center gap-1.5'>
      <ul role='list' aria-label={rank && t('group', { rank })} className='flex'>
        {meld.cards.map((card, index) => (
          <li key={card.id} className={cn(index > 0 && MELD_CARD_OVERLAP_CLASSES)}>
            <PlayingCard card={card} label={getCardLabel(card)} />
          </li>
        ))}
      </ul>
      {onAdd && (
        <ActionButton size='sm' variant='outline' isPending={isAdding} disabled={isSubmitting} onClick={onAdd}
          aria-label={rank && t('addTo', { rank })}>
          {t('addHere')}
        </ActionButton>
      )}
    </div>
  );
}
