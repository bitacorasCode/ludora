import { useTranslations } from 'next-intl';
import { type ComponentProps, useRef, useState } from 'react';

import { ConfirmationDialog } from '@/components/overlays';
import { Button } from '@/components/ui';

type RoomConfirmationButtonProps = Pick<
  ComponentProps<typeof Button>,
  'aria-label' | 'className' | 'disabled' | 'size' | 'variant'
> & {
  action: string;
  title: string;
  description: string;
  onConfirm: () => void;
};

export function RoomConfirmationButton({
  action,
  title,
  description,
  onConfirm,
  ...buttonProps
}: RoomConfirmationButtonProps) {
  const actions = useTranslations('Common.actions');
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);

  function openConfirmation() {
    setOpen(true);
  }

  function restoreFocus(event: Event) {
    event.preventDefault();
    trigger.current?.focus();
  }

  return (
    <>
      <Button ref={trigger} type='button' onClick={openConfirmation} {...buttonProps}>
        {action}
      </Button>
      <ConfirmationDialog
        open={open}
        onOpenChange={setOpen}
        onCloseAutoFocus={restoreFocus}
        title={title}
        description={description}
        confirmText={action}
        cancelText={actions('cancel')}
        onConfirm={onConfirm}
      />
    </>
  );
}
