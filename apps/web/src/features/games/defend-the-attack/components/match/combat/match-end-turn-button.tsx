import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';

import { ConfirmationDialog } from '@/components/overlays';
import { Button } from '@/components/ui';

type MatchEndTurnButtonProps = {
  movedArmies: boolean;
  conqueredTerritory: boolean;
  isSubmitting: boolean;
  onFinish: () => void;
};

export function MatchEndTurnButton({ movedArmies, conqueredTerritory, isSubmitting, onFinish }: MatchEndTurnButtonProps) {
  const t = useTranslations('DefendTheAttack.combat');
  const actions = useTranslations('Common.actions');
  const button = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const warnings = [
    ...(!movedArmies ? [t('endTurnWithoutMovement')] : []),
    ...(!conqueredTerritory ? [t('endTurnWithoutConquest')] : []),
  ];

  function requestEndTurn() {
    if (warnings.length) {
      setOpen(true);
      return;
    }

    onFinish();
  }

  function restoreButtonFocus(event: Event) {
    event.preventDefault();
    button.current?.focus();
  }

  return (
    <>
      <Button ref={button} type='button'
        className='pointer-events-auto group-data-[board-expanded]/board:max-sm:h-auto group-data-[board-expanded]/board:max-sm:min-h-9 group-data-[board-expanded]/board:max-sm:max-w-full group-data-[board-expanded]/board:max-sm:whitespace-normal'
        disabled={isSubmitting} onClick={requestEndTurn}>
        {t(isSubmitting ? 'movementSaving' : 'endTurn')}
      </Button>
      <ConfirmationDialog
        open={open}
        onOpenChange={setOpen}
        title={t('endTurnConfirmTitle')}
        description={warnings.join(' ')}
        confirmText={t('endTurn')}
        cancelText={actions('cancel')}
        onConfirm={onFinish}
        onCloseAutoFocus={restoreButtonFocus}
      />
    </>
  );
}
