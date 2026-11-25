'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useLayoutEffect, useRef, useState } from 'react';
import { useFormStatus } from 'react-dom';

import { Alert } from '@/components/feedback';
import { SubmitButton } from '@/components/forms';
import { useActionErrorToast } from '@/hooks';
import { isUnconfirmedApiOutcome, OPERATION_STATUS } from '@/lib/actions';
import { withSessionLock } from '@/lib/session/session-lock';

import { logoutUser } from '../actions';

function LogoutSubmitButton({ hasFailed }: { hasFailed: boolean }) {
  const t = useTranslations('Logout');
  const { pending } = useFormStatus();
  const buttonRef = useRef<HTMLButtonElement>(null);

  useLayoutEffect(() => {
    if (hasFailed && !pending) {
      buttonRef.current?.focus();
    }
  }, [hasFailed, pending]);

  return (
    <SubmitButton
      ref={buttonRef}
      variant='ghost'
      className='w-full justify-start'
      mainText={t('submit')}
      submittingText={t('submitting')}
      isSubmitting={pending}
    />
  );
}

export function LogoutButton() {
  const locale = useLocale();
  const t = useTranslations('Logout');
  const { dismissError, showError } = useActionErrorToast({ title: t('errorTitle') });
  const [failure, setFailure] = useState<{ outcomeUnconfirmed: boolean } | null>(null);

  async function handleLogout() {
    dismissError();
    setFailure(null);

    const result = await withSessionLock(() => logoutUser(locale));

    if (result.status === OPERATION_STATUS.error) {
      const outcomeUnconfirmed = isUnconfirmedApiOutcome(result.error);
      setFailure({ outcomeUnconfirmed });

      if (!outcomeUnconfirmed) showError(result.error);
    }
  }

  return (
    <form action={handleLogout} className='space-y-2'>
      <LogoutSubmitButton hasFailed={failure !== null} />
      {failure?.outcomeUnconfirmed && (
        <Alert
          status='error'
          title={t('unconfirmed.title')}
          message={t('unconfirmed.message')}
        />
      )}
    </form>
  );
}
