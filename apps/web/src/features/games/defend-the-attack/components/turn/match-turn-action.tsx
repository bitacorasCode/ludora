import { useTranslations } from 'next-intl';
import { type ComponentProps, useRef, useState } from 'react';

import { ActionButton } from '@/components/buttons';
import { ConfirmationDialog } from '@/components/overlays';
import type { Button } from '@/components/ui';

type MatchTurnActionProps = Pick<ComponentProps<typeof Button>, 'variant' | 'className' | 'disabled'> & {
  label: string;
  /** True while the action's request runs. */
  isPending?: boolean;
  pendingLabel?: string;
  confirm?: { title: string; description: string; actionLabel: string };
  onAction: () => void;
};

export function MatchTurnAction({ label, isPending = false, pendingLabel, confirm, onAction, ...button }: MatchTurnActionProps) {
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
      <ActionButton ref={trigger} isPending={isPending} pendingText={pendingLabel} onClick={requestAction} {...button}>
        {label}
      </ActionButton>
      {confirm && (
        <ConfirmationDialog open={open} onOpenChange={setOpen} title={confirm.title}
          description={confirm.description} confirmText={confirm.actionLabel} cancelText={actions('cancel')}
          onConfirm={onAction} onCloseAutoFocus={restoreFocus} />
      )}
    </>
  );
}
