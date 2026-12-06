import { Button, Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui';
import { APP_ROUTES } from '@/config/routes';
import { Link } from '@/i18n/navigation';

type MatchOutcomeDialogProps = {
  open: boolean;
  title: string;
  description: string;
  returnLabel: string;
  exitLabel: string;
  onDismiss: () => void;
  onReturnToMap?: () => void;
  onCloseAutoFocus: (event: Event) => void;
};

export function MatchOutcomeDialog({
  open, title, description, returnLabel, exitLabel, onDismiss, onReturnToMap, onCloseAutoFocus,
}: MatchOutcomeDialogProps) {
  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) onDismiss();
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent showCloseButton={false} onCloseAutoFocus={onCloseAutoFocus} className='max-w-md sm:p-8'>
        <DialogHeader className='space-y-3 pr-0 text-center'>
          <DialogTitle className='text-2xl leading-tight text-balance wrap-anywhere text-primary sm:text-3xl'>{title}</DialogTitle>
          <DialogDescription className='text-base wrap-anywhere'>{description}</DialogDescription>
        </DialogHeader>
        <div className='grid gap-2 sm:flex sm:justify-center'>
          <DialogClose asChild>
            <Button type='button' onClick={onReturnToMap}>{returnLabel}</Button>
          </DialogClose>
          <Button asChild variant='outline'><Link href={APP_ROUTES.games}>{exitLabel}</Link></Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
