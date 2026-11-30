import { useTranslations } from 'next-intl';

import { Button } from '@/components/ui';

type InitialPlacementControlsProps = {
  remaining: number;
  canUndo: boolean;
  isSubmitting: boolean;
  undo: () => void;
  confirm: () => void;
};

export function InitialPlacementControls({
  remaining, canUndo, isSubmitting, undo, confirm,
}: InitialPlacementControlsProps) {
  const t = useTranslations('DefendTheAttack');

  return (
    <div aria-busy={isSubmitting} className='flex flex-wrap justify-center gap-2'>
      <Button type='button' variant='secondary' disabled={!canUndo || isSubmitting} onClick={undo}>{t('undo')}</Button>
      <Button type='button' disabled={remaining !== 0 || isSubmitting} onClick={confirm}>
        {t(isSubmitting ? 'reinforcements.confirming' : 'reinforcements.confirm')}
      </Button>
    </div>
  );
}
