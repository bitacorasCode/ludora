'use client';

import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import { FormPageCard } from '@/components/forms';
import type { AuthReturnTo } from '@/lib/auth/return-to';

import { LOGIN_FORM_ID } from '../config';
import { LoginReturnNotice } from './login-return-notice';

export function LoginFormCard({ children, returnTo }: {
  children?: ReactNode;
  returnTo?: AuthReturnTo;
}) {
  const t = useTranslations('Login');
  const status = useTranslations('Common.status');

  return (
    <FormPageCard
      formId={LOGIN_FORM_ID}
      skipToForm={t('skipToForm')}
      title={t('title')}
      description={t('verificationHint')}
      contentClassName='min-h-109 min-[24rem]:min-h-97'
    >
      <LoginReturnNotice returnTo={returnTo} />
      {children ?? (
        <div id={LOGIN_FORM_ID} role='status' tabIndex={-1} className='text-muted-foreground'>
          {status('loadingForm')}
        </div>
      )}
    </FormPageCard>
  );
}
