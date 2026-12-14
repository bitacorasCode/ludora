'use client';

import { useTranslations } from 'next-intl';
import { type SubmitEvent, useId, useState } from 'react';

import { Form, SubmitButton } from '@/components/forms';
import { ContentDialog } from '@/components/overlays';
import {
  Button,
  Field,
  FieldLabel,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui';

import type { RoomMember } from '../../../schema';

type TransferRoomHostDialogProps = {
  candidates: RoomMember[];
  isPending: boolean;
  onTransfer: (targetMemberId: string, onSuccess: () => void) => void;
};

export function TransferRoomHostDialog({ candidates, isPending, onTransfer }: TransferRoomHostDialogProps) {
  const t = useTranslations('Rooms.transfer');
  const actions = useTranslations('Common.actions');
  const labelId = useId();
  const [open, setOpen] = useState(false);
  const [selection, setSelection] = useState('');
  const target = candidates.find((member) => member.id === selection);

  function close() {
    setSelection('');
    setOpen(false);
  }

  function onOpenChange(nextOpen: boolean) {
    if (isPending) return;
    if (nextOpen) setOpen(true);
    else close();
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (target && !isPending) onTransfer(target.id, close);
  }

  const trigger = (
    <Button type='button' size='lg' variant='outline' className='min-h-11' disabled={isPending}>
      {t('action')}
    </Button>
  );

  return (
    <ContentDialog open={open} onOpenChange={onOpenChange} title={t('action')} description={t('description')} trigger={trigger}>
      <Form onSubmit={handleSubmit} className='grid gap-5'>
        <Field>
          <FieldLabel htmlFor={labelId}>{t('player')}</FieldLabel>
          <Select value={target?.id ?? ''} onValueChange={setSelection} disabled={isPending}>
            <SelectTrigger id={labelId} className='w-full min-h-11 min-w-0'>
              <SelectValue placeholder={t('selectPlayer')} />
            </SelectTrigger>
            <SelectContent position='popper'>
              {candidates.map((member) => (
                <SelectItem key={member.id} value={member.id}>{member.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <div className='flex flex-wrap justify-end gap-2'>
          <Button type='button' variant='outline' onClick={close} disabled={isPending}>
            {actions('cancel')}
          </Button>
          <SubmitButton
            disabled={!target}
            isSubmitting={isPending}
            mainText={t('action')}
            submittingText={t('submitting')}
          />
        </div>
      </Form>
    </ContentDialog>
  );
}
