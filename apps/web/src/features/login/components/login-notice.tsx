import type { PasswordFormMode } from '@ludora/contracts/auth';
import { useTranslations } from 'next-intl';

import { Alert } from '@/components/feedback';

export type LoginNoticeProps = {
  completedPasswordMode?: PasswordFormMode;
  sessionExpired?: boolean;
};

export function LoginNotice({ completedPasswordMode, sessionExpired }: LoginNoticeProps) {
  const t = useTranslations();

  if (completedPasswordMode) {
    return (
      <Alert
        status='success'
        title={t(`PasswordRecovery.${completedPasswordMode}.success.title`)}
        message={t(`PasswordRecovery.${completedPasswordMode}.success.message`)}
      />
    );
  }

  if (sessionExpired) {
    return (
      <Alert
        status='warning'
        role='status'
        title={t('Login.sessionExpired.title')}
        message={t('Login.sessionExpired.message')}
      />
    );
  }

  return null;
}
