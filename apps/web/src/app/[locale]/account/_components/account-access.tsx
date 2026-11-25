import 'server-only';

import type { ReactNode } from 'react';

import type { AccountSection } from '@/config/routes';
import { redirect } from '@/i18n/navigation';
import { isAuthenticationError, OPERATION_STATUS } from '@/lib/actions';
import { type CurrentUser, getCurrentUserResult } from '@/lib/auth';
import { getRefreshToken, getSessionToken } from '@/lib/session';
import { getAccountLoginLocation } from '@/lib/session/constants';

import { SessionRecovery } from '../../_components/auth/session-recovery';

type AccountAccessProps = {
  children?: (user: CurrentUser) => ReactNode;
  fallback?: ReactNode;
  locale: string;
  section: AccountSection['href'];
};

export async function AccountAccess({ children, fallback = null, locale, section }: AccountAccessProps) {
  const session = await getCurrentUserResult();

  if (session.status === OPERATION_STATUS.success) return children?.(session.data) ?? null;

  if (!isAuthenticationError(session.error)) {
    return <SessionRecovery fallback={fallback} inAccount initialError={session.error} />;
  }

  if (await getRefreshToken()) {
    return <SessionRecovery fallback={fallback} inAccount />;
  }

  const href = getAccountLoginLocation(section, Boolean(await getSessionToken()));
  return redirect({ href, locale });
}
