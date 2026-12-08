import { useTranslations } from 'next-intl';

import { ActionButton } from '@/components/buttons';
import { Button } from '@/components/ui';

type ReinforcementPlacementControlsProps = {
  remaining: number;
  canUndo: boolean;
  isSubmitting: boolean;
  isConfirming: boolean;
  undo: () => void;
  confirm: () => void;
  reviewLastAttack?: () => void;
};

export function ReinforcementPlacementControls({
  remaining, canUndo, isSubmitting, isConfirming, undo, confirm, reviewLastAttack,
}: ReinforcementPlacementControlsProps) {
  const t = useTranslations('DefendTheAttack');

  return (
    <div aria-busy={isSubmitting} className='flex flex-wrap justify-center gap-2'>
      <Button type='button' variant='secondary' disabled={!canUndo || isSubmitting} onClick={undo}>{t('undo')}</Button>
      {reviewLastAttack && (
        <Button type='button' variant='secondary' disabled={isSubmitting} onClick={reviewLastAttack}>
          {t('combat.lastAttack')}
        </Button>
      )}
      <ActionButton isPending={isConfirming} pendingText={t('reinforcements.confirming')}
        disabled={remaining !== 0 || isSubmitting} onClick={confirm}>
        {t('reinforcements.confirm')}
      </ActionButton>
    </div>
  );
}
