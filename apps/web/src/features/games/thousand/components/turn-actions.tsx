import type { ThousandCard } from '@ludora/contracts/games/thousand';
import { useTranslations } from 'next-intl';

import { Button } from '@/components/ui';

import { useCardLabel } from '../hooks/use-card-label';

type TurnActionsProps = {
  selected: ThousandCard[];
  /** Shown once the viewer may lay down new groups this turn. */
  canLayDownGroups: boolean;
  isSelectionGroup: boolean;
  isSubmitting: boolean;
  onLayDownGroup: () => void;
  onDiscard: () => void;
};

/** Buttons for the selected cards during the viewer's turn. Discarding ends the turn. */
export function TurnActions({
  selected, canLayDownGroups, isSelectionGroup, isSubmitting, onLayDownGroup, onDiscard,
}: TurnActionsProps) {
  const t = useTranslations('Thousand.actions');
  const getCardLabel = useCardLabel();
  const [single] = selected;
  const canDiscard = selected.length === 1;

  return (
    <div className='flex flex-wrap justify-center gap-2'>
      {canLayDownGroups && (
        <Button type='button' variant='outline' disabled={!isSelectionGroup || isSubmitting} onClick={onLayDownGroup}>
          {t('layDownGroup')}
        </Button>
      )}
      <Button type='button' disabled={!canDiscard || isSubmitting} onClick={onDiscard}>
        {isSubmitting ? t('playing') : canDiscard ? t('discard', { card: getCardLabel(single) }) : t('chooseDiscard')}
      </Button>
    </div>
  );
}
