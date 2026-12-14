'use client';

import type { ComponentProps, ReactNode } from 'react';

import { Button, Spinner } from '@/components/ui';
import { useIsHydrated } from '@/hooks';

type ActionButtonProps = Omit<ComponentProps<typeof Button>, 'asChild'> & {
  /** True while this button's own request runs; shows a spinner and disables the button. */
  isPending: boolean;
  /** Replaces the label while pending. Without it, the spinner sits beside the usual label. */
  pendingText?: ReactNode;
};

/** Stays disabled until hydration, so a click cannot be lost or submit a form before its handler exists. */
export function ActionButton({
  isPending,
  pendingText,
  type = 'button',
  disabled = false,
  children,
  ...props
}: ActionButtonProps) {
  const isHydrated = useIsHydrated();

  return (
    <Button
      {...props}
      type={type}
      disabled={disabled || isPending || !isHydrated}
      aria-busy={isPending}
    >
      {isPending && (
        <Spinner
          aria-hidden='true'
          role='presentation'
          aria-label={undefined}
          className='motion-reduce:animate-none'
        />
      )}
      {isPending && pendingText !== undefined ? pendingText : children}
    </Button>
  );
}
