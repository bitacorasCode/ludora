'use client';

import { useRef, useTransition } from 'react';

import { ACTION_ERROR_CODES, type ActionResult, OPERATION_STATUS } from '@/lib/actions';

import { type ActionErrorToastOptions, useActionErrorToast } from './use-action-error-toast';
import { useProtectedRequest } from './use-protected-request';
import { useRequestScope } from './use-request-scope';

type ProtectedSubmissionOptions = ActionErrorToastOptions & { lockSession: boolean };

export function useProtectedSubmission({ lockSession, ...feedback }: ProtectedSubmissionOptions) {
  const { execute } = useProtectedRequest();
  const { capture } = useRequestScope();
  const { showError, dismissError } = useActionErrorToast(feedback);
  const [isPending, startTransition] = useTransition();
  const inFlight = useRef(false);

  function submit<TData>(operation: () => Promise<ActionResult<TData>>, onSuccess: (data: TData) => void) {
    if (inFlight.current) return;

    inFlight.current = true;
    dismissError();
    const isCurrent = capture();

    startTransition(async () => {
      try {
        const result = await execute(operation, { lockSession });

        if (!result || !isCurrent()) return;
        if (result.status === OPERATION_STATUS.error) {
          showError(result.error);
          return;
        }

        onSuccess(result.data);
      } catch {
        if (isCurrent()) showError({ errorCode: ACTION_ERROR_CODES.unexpected });
      } finally {
        inFlight.current = false;
      }
    });
  }

  return { isPending, submit };
}
