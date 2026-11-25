'use client';

import { unstable_rethrow, useRouter } from 'next/navigation';
import { useLocale } from 'next-intl';
import {
  useCallback,
  useMemo,
  useRef,
  useTransition,
} from 'react';

import { usePathname } from '@/i18n/navigation';
import { ACTION_ERROR_CODES, OPERATION_STATUS } from '@/lib/actions';
import { refreshAccountSession, refreshSession } from '@/lib/session/actions';
import { type RefreshSessionResult, SESSION_REFRESH_OUTCOME } from '@/lib/session/refresh-result';
import { withSessionLock } from '@/lib/session/session-lock';

export function useSessionRecoveryController({ inAccount = false } = {}) {
  const router = useRouter();
  const locale = useLocale();
  const pathname = usePathname();
  const returnTo = inAccount ? pathname : undefined;
  const [isRecoveringSession, startTransition] = useTransition();
  const pendingRecovery = useRef<Promise<RefreshSessionResult> | null>(null);

  const recoverSession = useCallback(() => {
    if (pendingRecovery.current) {
      return pendingRecovery.current;
    }

    const recovery = new Promise<RefreshSessionResult>((resolve) => {
      startTransition(async () => {
        try {
          const result = await withSessionLock(
            inAccount ? () => refreshAccountSession(locale, returnTo) : refreshSession,
          );

          if (
            result.status === OPERATION_STATUS.success
            && result.data !== SESSION_REFRESH_OUTCOME.renewed
          ) {
            router.refresh();
          }

          resolve(result);
        } catch (error) {
          resolve({
            status: OPERATION_STATUS.error,
            error: { errorCode: ACTION_ERROR_CODES.unexpected },
          });
          unstable_rethrow(error);
        }
      });
    }).finally(() => {
      pendingRecovery.current = null;
    });

    pendingRecovery.current = recovery;

    return recovery;
  }, [inAccount, locale, returnTo, router, startTransition]);

  return useMemo(
    () => ({ recoverSession, isRecoveringSession }),
    [recoverSession, isRecoveringSession],
  );
}
