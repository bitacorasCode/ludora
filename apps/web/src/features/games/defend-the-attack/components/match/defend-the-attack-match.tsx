'use client';

import { MATCH_PLAYER_COLORS } from '@ludora/contracts/games/defend-the-attack';
import { useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';

import { Button } from '@/components/ui';
import type { ActiveRoomMatch } from '@/features/rooms/schema';
import { cn } from '@/lib/utils';

import { useMatchOpening } from '../../hooks/use-match-opening';
import { BoardViewport } from '../board-viewport';
import { BoardMap } from '../map/board-map';
import type { BoardArtwork } from '../map/board-map-config';
import { MatchColorPicker } from './match-color-picker';
import { MatchTable } from './match-table';

type DefendTheAttackMatchProps = {
  roomId: string;
  room: ActiveRoomMatch;
  artwork: BoardArtwork;
  legend: ReactNode;
};

export function DefendTheAttackMatch({ roomId, room, artwork, legend }: DefendTheAttackMatchProps) {
  const t = useTranslations('DefendTheAttack.opening');
  const guests = useTranslations('Rooms.members');
  const [isExpanded, setIsExpanded] = useState(false);
  const { opening, memberId, canChooseColor, canRoll, isSubmitting, chooseColor, roll } = useMatchOpening(roomId, room);
  const { width, height } = artwork.frame;
  const players = opening.players.map((player) => ({
    memberId: player.memberId,
    name: player.guestNumber === null ? player.name ?? guests('guest') : guests('guestAlias', { number: player.guestNumber }),
    color: player.color ? MATCH_PLAYER_COLORS[player.color] : null,
    colorName: player.color ? t(`colors.${player.color}`) : null,
    roll: opening.rolls.find((entry) => entry.memberId === player.memberId)?.value,
  }));
  const playerColors = Object.fromEntries(players.flatMap(({ memberId, color }) => color ? [[memberId, color]] : []));
  const claimedColors = new Set(opening.players.flatMap(({ color }) => color ? [color] : []));
  const firstPlayer = players.find((player) => player.memberId === opening.firstPlayerId);
  const isChoosingColors = claimedColors.size < players.length;
  let status = t(opening.round > 1 ? 'tie' : 'prompt');

  if (firstPlayer) status = t('firstTurn', { name: firstPlayer.name });
  if (isChoosingColors) status = t(canChooseColor ? 'chooseColor' : 'waitingForColors');

  const viewerControls = canChooseColor ? (
    <MatchColorPicker claimedColors={claimedColors} isSubmitting={isSubmitting} onChoose={chooseColor} />
  ) : canRoll && (
    <Button type='button' size='lg' onClick={roll} disabled={isSubmitting}>
      {t(isSubmitting ? 'rolling' : 'roll')}
    </Button>
  );

  return (
    <div data-board-expanded={isExpanded || undefined}
      className={cn('group/board grid min-w-0 gap-3', isExpanded && 'min-h-0 flex-1 grid-rows-[auto_minmax(0,1fr)] gap-2')}>
      <p className='text-center text-sm font-medium text-muted-foreground' role='status'>{status}</p>
      <MatchTable players={players} memberId={memberId} isExpanded={isExpanded}
        board={
          <BoardViewport aspectRatio={width / height} isExpanded={isExpanded}
            onToggleExpand={() => setIsExpanded((expanded) => !expanded)}>
            <BoardMap artwork={artwork} territories={opening.territories} playerColors={playerColors} />
          </BoardViewport>
        }
        legend={legend}
        viewerControls={viewerControls}
      />
    </div>
  );
}
