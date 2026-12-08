import type { ComponentProps } from 'react';

import { cn } from '@/lib/utils';

export function MatchStatus({ className, ...props }: Omit<ComponentProps<'p'>, 'role'>) {
  return (
    <p
      role='status'
      className={cn(
        'rounded-lg border border-border bg-card px-3 py-1.5 text-center text-sm font-medium text-card-foreground',
        className,
      )}
      {...props}
    />
  );
}
