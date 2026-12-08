import { useTranslations } from 'next-intl';
import type { ReactNode, Ref } from 'react';

import { PageTitle } from '@/components/typography';
import { Button } from '@/components/ui';
import { cn } from '@/lib/utils';

type BoardHeadingProps = {
  onToggleView: () => void;
  showTerritories?: boolean;
  className?: string;
  children?: ReactNode;
  viewTrigger?: Ref<HTMLButtonElement>;
};

export function BoardHeading({ onToggleView, showTerritories = false, className, children, viewTrigger }: BoardHeadingProps) {
  const catalog = useTranslations('Catalog.games.defend-the-attack');
  const t = useTranslations('DefendTheAttack.territoryView');
  const viewTriggerClasses = cn(
    'h-auto min-h-8 max-w-full justify-start whitespace-normal text-start',
    !showTerritories && [
      'sr-only focus-visible:not-sr-only focus-visible:absolute focus-visible:start-0 focus-visible:top-full',
      'focus-visible:mt-1 focus-visible:bg-card focus-visible:px-3 focus-visible:text-card-foreground',
    ],
  );

  return (
    <header className={cn('flex min-w-0 items-start justify-between gap-x-2', className)}>
      <div className='pointer-events-auto relative min-w-0 sm:flex sm:min-h-10 sm:items-center sm:gap-3 sm:group-data-[board-expanded]/board:min-h-12'>
        <PageTitle className='min-w-0 py-1 text-base leading-tight group-data-[board-expanded]/board:text-defend-board-accent sm:text-xl'>
          {catalog('title')}
        </PageTitle>
        <Button ref={viewTrigger} type='button' variant='ghost' size='sm'
          className={viewTriggerClasses} onClick={onToggleView}>
          {t(showTerritories ? 'showMap' : 'showList')}
        </Button>
      </div>
      {children}
    </header>
  );
}
