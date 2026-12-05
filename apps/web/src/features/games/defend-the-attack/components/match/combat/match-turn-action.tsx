import { useTranslations } from 'next-intl';
import { type ComponentProps, useRef, useState } from 'react';

import { ConfirmationDialog } from '@/components/overlays';
import { Button } from '@/components/ui';

type MatchTurnActionProps = Pick<ComponentProps<typeof Button>, 'variant' | 'className' | 'disabled'> & {
  label: string;
  confirm?: { title: string; description: string; actionLabel: string };
  onAction: () => void;
};

export function MatchTurnAction({ label, confirm, onAction, ...button }: MatchTurnActionProps) {
  const actions = useTranslations('Common.actions');
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);

  function requestAction() {
    if (confirm) setOpen(true);
    else onAction();
  }

  function restoreFocus(event: Event) {
    event.preventDefault();
    trigger.current?.focus();
  }

  return (
    <>
      <Button ref={trigger} type='button' onClick={requestAction} {...button}>{label}</Button>
      {confirm && (
        <ConfirmationDialog open={open} onOpenChange={setOpen} title={confirm.title}
          description={confirm.description} confirmText={confirm.actionLabel} cancelText={actions('cancel')}
          onConfirm={onAction} onCloseAutoFocus={restoreFocus} />
      )}
    </>
  );
}
