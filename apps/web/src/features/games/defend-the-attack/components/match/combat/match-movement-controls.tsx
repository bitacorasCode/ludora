import { useTranslations } from 'next-intl';

import { Button } from '@/components/ui';

type MatchMovementControlsProps = {
  canUndo: boolean;
  isSubmitting: boolean;
  undo: () => void;
  reviewLastAttack?: () => void;
};

export function MatchMovementControls({
  canUndo, isSubmitting, undo, reviewLastAttack,
}: MatchMovementControlsProps) {
  const t = useTranslations('DefendTheAttack');

  return (
    <div className='flex flex-wrap justify-center gap-2'>
      <Button type='button' variant='secondary' disabled={!canUndo || isSubmitting} onClick={undo}>{t('undo')}</Button>
      {reviewLastAttack && (
        <Button type='button' variant='secondary' disabled={isSubmitting} onClick={reviewLastAttack}>
          {t('combat.lastAttack')}
        </Button>
      )}
    </div>
  );
}
