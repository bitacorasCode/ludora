import type { ThousandCard } from '@ludora/contracts/games/thousand';
import { useTranslations } from 'next-intl';

import { ActionButton } from '@/components/buttons';

import { useEnglishCardLabel } from '../../cards/english/hooks/use-english-card-label';

type TurnActionsProps = {
  selected: ThousandCard[];
  canLayDownGroups: boolean;
  isSelectionGroup: boolean;
  isSubmitting: boolean;
  isLayingDownGroup: boolean;
  isDiscarding: boolean;
  onLayDownGroup: () => void;
  onDiscard: () => void;
};

/** Discarding ends the turn. */
export function TurnActions({
  selected, canLayDownGroups, isSelectionGroup, isSubmitting, isLayingDownGroup, isDiscarding, onLayDownGroup, onDiscard,
}: TurnActionsProps) {
  const t = useTranslations('Thousand.actions');
  const { getCardLabel } = useEnglishCardLabel();
  const [single] = selected;
  const canDiscard = selected.length === 1;

  return (
    <div className='flex flex-wrap justify-center gap-2'>
      {canLayDownGroups && (
        <ActionButton variant='outline' isPending={isLayingDownGroup} disabled={!isSelectionGroup || isSubmitting}
          onClick={onLayDownGroup}>
          {t('layDownGroup')}
        </ActionButton>
      )}
      <ActionButton isPending={isDiscarding} pendingText={t('discarding')} disabled={!canDiscard || isSubmitting}
        onClick={onDiscard}>
        {canDiscard ? t('discard', { card: getCardLabel(single) }) : t('chooseDiscard')}
      </ActionButton>
    </div>
  );
}
