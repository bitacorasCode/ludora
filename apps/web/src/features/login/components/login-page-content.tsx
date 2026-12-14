'use client';

import { AUTH_VALIDATION } from '@ludora/contracts/auth';
import { useTranslations } from 'next-intl';

import { TransitionAlert } from '@/components/feedback';
import { Form, FormTextField, SubmitButton } from '@/components/forms';
import { Button, FieldGroup, FieldSet } from '@/components/ui';
import { APP_ROUTES } from '@/config/routes';
import { SocialAuthOptions } from '@/features/social-auth/components/social-auth-options';
import { Link } from '@/i18n/navigation';
import type { ActionError } from '@/lib/actions';
import { type AuthReturnTo, getAuthLocation } from '@/lib/auth/return-to';

import { LOGIN_ERROR_CODES, LOGIN_FORM_ID } from '../config';
import useLoginForm from '../hooks/use-login-form';
import { LoginFormCard } from './login-form-card';
import { LoginNotice, type LoginNoticeProps } from './login-notice';

export function LoginPageContent({
  returnTo,
  socialAuthError,
  ...notice
}: LoginNoticeProps & {
  returnTo?: AuthReturnTo;
  socialAuthError?: ActionError;
}) {
  const t = useTranslations('Login');

  const {
    form,
    onSubmit,
    hasInvalidCredentials,
    clearCredentialsError,
    isSubmitting,
  } = useLoginForm(returnTo);

  return (
    <LoginFormCard returnTo={returnTo}>
      <LoginNotice {...notice} />
      <SocialAuthOptions
        disabled={isSubmitting}
        callbackError={socialAuthError}
        returnTo={returnTo}
      />
      <Form
        id={LOGIN_FORM_ID}
        aria-label={t('title')}
        aria-busy={isSubmitting}
        tabIndex={-1}
        onSubmit={form.handleSubmit(onSubmit)}
        onChange={clearCredentialsError}
        noValidate
      >
        <FieldSet disabled={isSubmitting}>
          <FieldGroup>
            <FormTextField
              control={form.control}
              name='email'
              inputType='email'
              autoComplete='email'
              label={t('fields.email.label')}
              placeholder={t('fields.email.placeholder')}
            />

            <div>
              <FormTextField
                control={form.control}
                name='password'
                inputType='password'
                autoComplete='current-password'
                maxLength={AUTH_VALIDATION.passwordMaxLength}
                label={t('fields.password.label')}
                placeholder={t('fields.password.placeholder')}
              />

              <Button asChild variant='link' className='mt-2 px-0'>
                <Link href={APP_ROUTES.forgotPassword}>
                  {t('forgotPassword')}
                </Link>
              </Button>

              <TransitionAlert
                open={hasInvalidCredentials}
                status='error'
                title={t('feedback.errorTitle')}
                message={t(`errors.${LOGIN_ERROR_CODES.invalidCredentials}`)}
              />
            </div>

            <div className='flex flex-row-reverse flex-wrap items-center gap-3'>
              <SubmitButton
                isSubmitting={isSubmitting}
                mainText={t('submit')}
                submittingText={t('submitting')}
              />
              <Button asChild variant='link' className='mr-auto'>
                <Link href={getAuthLocation(APP_ROUTES.register, returnTo)}>{t('register')}</Link>
              </Button>
            </div>
          </FieldGroup>
        </FieldSet>
      </Form>
    </LoginFormCard>
  );
}
