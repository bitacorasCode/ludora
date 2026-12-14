'use client';

import type { ComponentProps } from 'react';

import { ActionButton } from '@/components/buttons';
import { useIsHydrated } from '@/hooks';

type SubmitButtonProps = Omit<
  ComponentProps<typeof ActionButton>,
  'type' | 'children' | 'isPending' | 'pendingText'
> & {
  mainText: string;
  submittingText: string;
  isSubmitting: boolean;
};

/** Stays disabled until hydration, so the browser cannot submit the form before its handler exists. */
export function SubmitButton({
  mainText,
  submittingText,
  isSubmitting,
  disabled = false,
  ...props
}: SubmitButtonProps) {
  const isHydrated = useIsHydrated();

  return (
    <ActionButton
      {...props}
      type='submit'
      disabled={disabled || !isHydrated}
      isPending={isSubmitting}
      pendingText={submittingText}
    >
      {mainText}
    </ActionButton>
  );
}
