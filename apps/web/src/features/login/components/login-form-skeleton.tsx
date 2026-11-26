'use client';

import { useTranslations } from 'next-intl';

import { FormPageSkeleton } from '@/components/forms';
import { Skeleton } from '@/components/ui';
import { buttonVariants } from '@/components/ui/button';
import type { AuthReturnTo } from '@/lib/auth/return-to';
import { cn } from '@/lib/utils';

import { LOGIN_FORM_ID } from '../config';
import { LoginFormCard } from './login-form-card';
import { LoginNotice, type LoginNoticeProps } from './login-notice';

const LOGIN_FORM_FIELD_COUNT = 2;

export function LoginFormSkeleton({ returnTo, ...notice }: LoginNoticeProps & {
  returnTo?: AuthReturnTo;
}) {
  const t = useTranslations('Login');
  const actionClassName = buttonVariants({ variant: 'ghost' });
  const afterFields = (
    <>
      <div className='mt-2 flex h-9 items-center'>
        <Skeleton className='h-3 w-40' />
      </div>
      <div className='mt-2 flex flex-row-reverse flex-wrap items-center gap-3'>
        <Skeleton className={actionClassName}>
          <span className='invisible'>{t('submit')}</span>
        </Skeleton>
        <div className={cn(actionClassName, 'relative mr-auto')}>
          <span className='invisible'>{t('register')}</span>
          <Skeleton className='absolute inset-x-3 h-3' />
        </div>
      </div>
    </>
  );

  return (
    <LoginFormCard returnTo={returnTo}>
      {(notice.completedPasswordMode || notice.sessionExpired) && (
        <div aria-hidden='true' className='relative flow-root'>
          <div className='invisible'>
            <LoginNotice {...notice} />
          </div>
          <Skeleton className='absolute inset-x-0 top-0 bottom-4 rounded-2xl' />
        </div>
      )}
      <FormPageSkeleton
        formId={LOGIN_FORM_ID}
        fields={LOGIN_FORM_FIELD_COUNT}
        afterFields={afterFields}
      />
    </LoginFormCard>
  );
}
