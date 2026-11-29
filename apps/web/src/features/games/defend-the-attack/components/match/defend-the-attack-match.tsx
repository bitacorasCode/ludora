'use client';

import { MATCH_PLAYER_COLORS } from '@ludora/contracts/games/defend-the-attack';
import { useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';

import { Button } from '@/components/ui';
import type { ActiveRoomMatch } from '@/features/rooms/schema';
import { cn } from '@/lib/utils';

import { useInitialPlacement } from '../../hooks/use-initial-placement';
import { useMatchOpening } from '../../hooks/use-match-opening';
import { useTerritorySelection } from '../../hooks/use-territory-selection';
import { BoardViewport } from '../board-viewport';
import { BoardMap } from '../map/board-map';
import type { BoardArtwork } from '../map/board-map-config';
import { InitialPlacementControls } from './initial-placement-controls';
import { MatchColorPicker } from './match-color-picker';
import { MatchMissionNotice } from './match-mission-notice';
import { MatchTable } from './match-table';

type DefendTheAttackMatchProps = {
  roomId: string;
  room: ActiveRoomMatch;
  artwork: BoardArtwork;
  legend: ReactNode;
};

export function DefendTheAttackMatch({ roomId, room, artwork, legend }: DefendTheAttackMatchProps) {
  const t = useTranslations('DefendTheAttack.opening');
  const missions = useTranslations('DefendTheAttack.missions');
  const reinforcement = useTranslations('DefendTheAttack.reinforcements');
  const guests = useTranslations('Rooms.members');
  const [isExpanded, setIsExpanded] = useState(false);
  const {
    opening, memberId, viewerMission, canChooseColor, canPlace, canRoll, isSubmitting, chooseColor, confirmPlacement, roll,
  } = useMatchOpening(roomId, room);
  const selection = useTerritorySelection();
  const placement = useInitialPlacement(opening.territories, canPlace ? memberId : null,
    selection.selected, isSubmitting, confirmPlacement);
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
  const placementPlayer = players.find((player) => player.memberId === opening.initialPlacementMemberId);
  const isChoosingColors = claimedColors.size < players.length;

  function getStatus() {
    if (isChoosingColors) return t(canChooseColor ? 'chooseColor' : 'waitingForColors');
    if (canPlace) return reinforcement('yourTurn');
    if (placementPlayer) return reinforcement('otherTurn', { name: placementPlayer.name });
    if (firstPlayer) return reinforcement('complete', { name: firstPlayer.name });
    if (!viewerMission && opening.eligibleMemberIds.includes(memberId)) return missions('dealing');
    return t(opening.round > 1 ? 'tie' : 'prompt');
  }

  function renderViewerControls() {
    if (canChooseColor) return <MatchColorPicker claimedColors={claimedColors} isSubmitting={isSubmitting} onChoose={chooseColor} />;
    if (canPlace) return <InitialPlacementControls {...placement.controls} />;
    if (!canRoll) return null;

    return (
      <Button type='button' size='lg' onClick={roll} disabled={isSubmitting}>
        {t(isSubmitting ? 'rolling' : 'roll')}
      </Button>
    );
  }

  const status = getStatus();
  const viewerControls = renderViewerControls();
  const showMissionInitially = canRoll && !opening.rolls.some((roll) => roll.memberId === memberId);
  const missionControl = viewerMission && !isChoosingColors && (
    <MatchMissionNotice key={memberId} mission={viewerMission} showInitially={showMissionInitially} />
  );

  return (
    <div data-board-expanded={isExpanded || undefined}
      className={cn('group/board min-w-0', isExpanded && 'fixed inset-x-0 top-0 z-40 h-dvh')}>
      <MatchTable players={players} memberId={memberId} isExpanded={isExpanded} status={status}
        isPlacingReinforcements={Boolean(placementPlayer)}
        board={
          <BoardViewport aspectRatio={width / height} isExpanded={isExpanded}
            onToggleExpand={() => setIsExpanded((expanded) => !expanded)}>
            <BoardMap artwork={artwork} territories={placement.displayedTerritories} playerColors={playerColors}
              selection={selection} reinforcementTargets={placement.targets} onAdjustArmies={placement.adjustArmies} />
          </BoardViewport>
        }
        legend={legend}
        missionControl={missionControl}
        viewerControls={viewerControls}
      />
    </div>
  );
}
