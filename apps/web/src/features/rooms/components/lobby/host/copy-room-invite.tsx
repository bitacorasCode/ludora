'use client';

import { Copy01Icon } from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import { useTranslations } from 'next-intl';
import { type FocusEvent, useId, useState } from 'react';
import { toast } from 'sonner';

import { Button, Input, Label } from '@/components/ui';

export function CopyRoomInvite({ invitationPath, disabled }: { invitationPath: string; disabled: boolean }) {
  const t = useTranslations('Rooms.invite');
  const inputId = useId();
  const [manualLink, setManualLink] = useState<string | null>(null);

  async function copyInvite() {
    const link = new URL(invitationPath, window.location.origin).href;

    try {
      await navigator.clipboard.writeText(link);
      setManualLink(null);
      toast.success(t('copied'));
    } catch {
      setManualLink(link);
    }
  }

  function selectLink(event: FocusEvent<HTMLInputElement>) {
    event.currentTarget.select();
  }

  return (
    <div className='flex w-full min-w-0 flex-col items-start gap-2 sm:w-auto'>
      <Button type='button' size='lg' className='min-h-11' disabled={disabled} onClick={copyInvite}>
        <HugeiconsIcon icon={Copy01Icon} aria-hidden='true' />
        {t('copy')}
      </Button>
      {manualLink && (
        <div className='grid w-full max-w-sm gap-2'>
          <Label htmlFor={inputId}>{t('manualCopy')}</Label>
          <Input id={inputId} value={manualLink} readOnly onFocus={selectLink} />
        </div>
      )}
    </div>
  );
}
