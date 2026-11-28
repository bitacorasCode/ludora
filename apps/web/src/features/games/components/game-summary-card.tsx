import type { GameDefinition } from '@ludora/contracts/games';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui';

type GameSummaryCardProps = {
  game: GameDefinition;
  heading?: 'h2' | 'h3';
  footer: ReactNode;
  className?: string;
};

export function GameSummaryCard({ game, heading: Heading = 'h2', footer, className }: GameSummaryCardProps) {
  const t = useTranslations('Catalog');
  const { id, minPlayers, maxPlayers } = game;

  return (
    <Card size='sm' className={className}>
      <CardHeader>
        <CardTitle><Heading>{t(`games.${id}.title`)}</Heading></CardTitle>
        <CardDescription>{t(`games.${id}.description`)}</CardDescription>
        <p className='text-sm font-medium'>{t('playerRange', { minPlayers, maxPlayers })}</p>
      </CardHeader>
      <CardFooter className='flex-wrap gap-x-4 gap-y-2'>{footer}</CardFooter>
    </Card>
  );
}
