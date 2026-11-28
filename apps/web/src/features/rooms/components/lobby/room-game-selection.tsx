import { GAME_DEFINITIONS, type GameId, isGameCompatible } from '@ludora/contracts/games';
import { useTranslations } from 'next-intl';

import { BodyText, SectionTitle } from '@/components/typography';
import { Button } from '@/components/ui';
import { GameSummaryCard } from '@/features/games/components/game-summary-card';

type RoomGameSelectionProps = {
  selectedGameId: GameId | null;
  connectedPlayers: number;
  isPending: boolean;
  onSelect?: (gameId: GameId) => void;
  onStart?: () => void;
};

export function RoomGameSelection({
  selectedGameId,
  connectedPlayers,
  isPending,
  onSelect,
  onStart,
}: RoomGameSelectionProps) {
  const t = useTranslations('Rooms.game');
  const match = useTranslations('Rooms.match');
  const catalog = useTranslations('Catalog');
  const games = GAME_DEFINITIONS
    .filter(({ id }) => onSelect || id === selectedGameId)
    .map((game) => ({ game, compatible: isGameCompatible(game, connectedPlayers) }))
    .sort((first, second) => Number(second.compatible) - Number(first.compatible));

  const options = games.map(({ game, compatible }) => {
    const { id, minPlayers, maxPlayers } = game;
    const selected = id === selectedGameId;
    const playerCountMessage = connectedPlayers < minPlayers ? 'tooFew' : 'tooMany';
    const footer = (
      <>
        {selected && <p className='text-sm font-medium text-primary'>{t('selected')}</p>}
        {onSelect && !selected && (
          <Button
            type='button'
            size='sm'
            variant='outline'
            disabled={isPending || !compatible}
            aria-label={t('select', { game: catalog(`games.${id}.title`) })}
            onClick={() => onSelect(id)}
          >
            {t('choose')}
          </Button>
        )}
        {!compatible && (
          <p className='text-sm text-muted-foreground'>{t(playerCountMessage, { minPlayers, maxPlayers })}</p>
        )}
        {selected && onStart && (
          <Button type='button' disabled={isPending || !compatible} onClick={onStart}>
            {match('start')}
          </Button>
        )}
      </>
    );

    return (
      <li key={id}>
        <GameSummaryCard
          game={game}
          heading='h3'
          footer={footer}
          className={compatible ? undefined : 'bg-muted/50 shadow-none'}
        />
      </li>
    );
  });

  return (
    <section className='grid gap-3' aria-label={t('title')}>
      <SectionTitle>{t('title')}</SectionTitle>
      {options.length > 0
        ? <ul role='list' className='grid gap-3 sm:grid-cols-2'>{options}</ul>
        : <BodyText>{t('waiting')}</BodyText>}
    </section>
  );
}
