import { isEnglishJoker } from '@ludora/contracts/cards/english';
import { isThousandWildcard, type ThousandMeld } from '@ludora/contracts/games/thousand';
import { useTranslations } from 'next-intl';

import { ActionButton } from '@/components/buttons';
import { cn } from '@/lib/utils';

import { EnglishCardFace } from '../../cards/english/components/english-card-face';
import { useEnglishCardLabel } from '../../cards/english/hooks/use-english-card-label';

// Table groups use small overlapping cards; each card still shows its corner.
const MELD_CARD_OVERLAP_CLASSES = '-ms-6 sm:-ms-7';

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
  const { getCardLabel, getRankLabel } = useEnglishCardLabel();
  // Every group has at least two natural cards, which give its rank.
  const natural = meld.cards.find((card) => !isThousandWildcard(card));
  const rank = natural && !isEnglishJoker(natural) ? getRankLabel(natural.rank) : undefined;

  return (
    <div className='grid justify-items-center gap-1'>
      <ul role='list' aria-label={rank && t('group', { rank })} className='flex'>
        {meld.cards.map((card, index) => (
          <li key={card.id} className={cn(index > 0 && MELD_CARD_OVERLAP_CLASSES)}>
            <EnglishCardFace card={card} size='sm' label={getCardLabel(card)} />
          </li>
        ))}
      </ul>
      {onAdd && (
        <ActionButton size='xs' variant='outline' isPending={isAdding} disabled={isSubmitting} onClick={onAdd}
          aria-label={rank && t('addTo', { rank })}>
          {t('addHere')}
        </ActionButton>
      )}
    </div>
  );
}
