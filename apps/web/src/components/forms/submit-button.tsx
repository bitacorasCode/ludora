import type { ComponentProps } from 'react';

import { ActionButton } from '@/components/buttons';

type SubmitButtonProps = Omit<
  ComponentProps<typeof ActionButton>,
  'type' | 'children' | 'isPending' | 'pendingText'
> & {
  mainText: string;
  submittingText: string;
  isSubmitting: boolean;
};

export function SubmitButton({
  mainText,
  submittingText,
  isSubmitting,
  ...props
}: SubmitButtonProps) {
  return (
    <ActionButton
      {...props}
      type='submit'
      isPending={isSubmitting}
      pendingText={submittingText}
    >
      {mainText}
    </ActionButton>
  );
}
