'use client';

import { MATCH_PLAYER_COLORS, REINFORCEMENT_SOURCE } from '@ludora/contracts/games/defend-the-attack';
import { useTranslations } from 'next-intl';
import { type ReactNode, useRef, useState } from 'react';

import { Button } from '@/components/ui';
import { cn } from '@/lib/utils';

import { useArmyMovement } from '../../hooks/use-army-movement';
import { useAttackFeedback } from '../../hooks/use-attack-feedback';
import { useMatchAttack } from '../../hooks/use-match-attack';
import { useMatchState } from '../../hooks/use-match-state';
import { useReinforcementPlacement } from '../../hooks/use-reinforcement-placement';
import { useTerritorySelection } from '../../hooks/use-territory-selection';
import type { DefendTheAttackRoom } from '../../types';
import { BoardViewport } from '../board-viewport';
import { BoardMap } from '../map/board-map';
import type { BoardArtwork } from '../map/board-map-config';
import { BoardDiceRoll } from './combat/board-dice-roll';
import { MatchAttackDialog } from './combat/match-attack-dialog';
import { MatchAttackTray } from './combat/match-attack-tray';
import { MatchCombatControls } from './combat/match-combat-controls';
import { MatchEndTurnButton } from './combat/match-end-turn-button';
import { MatchMovementControls } from './combat/match-movement-controls';
import { MatchColorPicker } from './match-color-picker';
import { MatchMissionNotice } from './match-mission-notice';
import { MatchTable } from './match-table';
import { ReinforcementPlacementControls } from './reinforcement-placement-controls';

type DefendTheAttackMatchProps = {
  roomId: string;
  room: DefendTheAttackRoom;
  artwork: BoardArtwork;
  legend: ReactNode;
};

export function DefendTheAttackMatch({ roomId, room, artwork, legend }: DefendTheAttackMatchProps) {
  const t = useTranslations('DefendTheAttack.opening');
  const combat = useTranslations('DefendTheAttack.combat');
  const continents = useTranslations('DefendTheAttack.continents');
  const missions = useTranslations('DefendTheAttack.missions');
  const reinforcement = useTranslations('DefendTheAttack.reinforcements');
  const guests = useTranslations('Rooms.members');
  const [isExpanded, setIsExpanded] = useState(false);
  const boardRef = useRef<SVGSVGElement>(null);
  const {
    opening, memberId, viewerMission, canChooseColor, canPlace, canRoll, canAttack, canMove,
    isReinforcementPhase, isMovementPhase, isSubmitting,
    chooseColor, confirmPlacement, roll, confirmAttack, beginMovement, endTurn,
  } = useMatchState(roomId, room);
  const selection = useTerritorySelection();
  const feedback = useAttackFeedback(opening.combat?.lastAttack ?? null);
  const actionsDisabled = isSubmitting || feedback.isRolling;
  const placement = useReinforcementPlacement(opening, canPlace ? memberId : null,
    actionsDisabled, confirmPlacement);
  const attack = useMatchAttack({
    opening, memberId, isCombatTurn: canAttack && !feedback.isRolling, isSubmitting: actionsDisabled, selection, onConfirm: confirmAttack,
  });
  const movement = useArmyMovement({ opening, memberId, canMove, isSubmitting: actionsDisabled, selection });
  const { width, height } = artwork.frame;
  const previousTerritories = feedback.isRolling ? feedback.liveAttack?.previousTerritories : undefined;
  const currentTerritories = canMove ? movement.territories : placement.displayedTerritories;
  const boardTerritories = previousTerritories
    ? currentTerritories.map((territory) => previousTerritories.find(({ territoryId }) => territoryId === territory.territoryId) ?? territory)
    : currentTerritories;
  const territoryCounts = new Map<string, number>();
  for (const { memberId: owner } of boardTerritories) {
    territoryCounts.set(owner, (territoryCounts.get(owner) ?? 0) + 1);
  }
  const players = opening.players.map((player) => {
    const roll = opening.combat ? undefined : opening.rolls.find((entry) => entry.memberId === player.memberId);

    return {
      memberId: player.memberId,
      name: player.guestNumber === null ? player.name ?? guests('guest') : guests('guestAlias', { number: player.guestNumber }),
      color: player.color ? MATCH_PLAYER_COLORS[player.color] : null,
      colorName: player.color ? t(`colors.${player.color}`) : null,
      territoryCount: boardTerritories.length ? territoryCounts.get(player.memberId) ?? 0 : null,
      roll,
      eliminatedFromRoll: Boolean(roll && roll.round < opening.round && !opening.eligibleMemberIds.includes(player.memberId)),
    };
  });
  const playerColors = Object.fromEntries(players.flatMap(({ memberId, color }) => color ? [[memberId, color]] : []));
  const claimedColors = new Set(opening.players.flatMap(({ color }) => color ? [color] : []));
  const placementMemberId = isReinforcementPhase ? opening.combat?.turnMemberId : opening.initialPlacementMemberId;
  const placementPlayer = players.find((player) => player.memberId === placementMemberId);
  const combatPlayer = players.find((player) => player.memberId === opening.combat?.turnMemberId);
  const isChoosingColors = claimedColors.size < players.length;

  function getCombatStatus() {
    if (!combatPlayer) return combat('noOpponents');
    if (isMovementPhase) return getMovementStatus(combatPlayer.name);
    if (!canAttack) return combat('otherTurn', { name: combatPlayer.name });
    if (!attack.hasOrigin) return combat('chooseOrigin');
    return combat(attack.hasTargets ? 'chooseTarget' : 'noTargets');
  }

  function getMovementStatus(playerName: string) {
    if (!canMove) return combat('movementOtherTurn', { name: playerName });
    if (!movement.hasOrigin) return combat('chooseOrigin');
    return combat(movement.hasTargets ? 'movementChooseTarget' : 'movementNoTargets');
  }

  function startMovement() {
    beginMovement(selection.clearSelection);
  }

  function finishTurn() {
    endTurn(movement.hasChanges ? movement.moves : []);
  }

  function undoArmyChange() {
    const undo = canMove ? movement.undo : placement.undo;
    undo();

    if (!selection.selected) return;

    const territory = boardRef.current?.getElementById(selection.selected);
    if (territory instanceof SVGElement) territory.focus({ preventScroll: true });
  }

  function getStatus() {
    if (feedback.isRolling) return combat('rolling');
    if (canPlace) {
      const message = placement.onlyContinentBonusesRemain ? 'remainingRestricted' : 'remaining';
      return reinforcement(message, { remaining: placement.remaining, total: placement.total });
    }
    if (placementPlayer && opening.reinforcements) {
      return reinforcement('otherTurn', { name: placementPlayer.name, count: opening.reinforcements.total });
    }
    if (opening.combat) return getCombatStatus();
    if (isChoosingColors) return t(canChooseColor ? 'chooseColor' : 'waitingForColors');
    if (!viewerMission && opening.eligibleMemberIds.includes(memberId)) return missions('dealing');
    return t(opening.round > 1 ? 'tie' : 'prompt');
  }

  function renderViewerControls() {
    if (canPlace) return <ReinforcementPlacementControls remaining={placement.remaining} canUndo={placement.canUndo}
      isSubmitting={actionsDisabled} undo={undoArmyChange} confirm={placement.confirm}
      reviewLastAttack={feedback.hasResult ? feedback.review : undefined} />;
    if (canMove) return <MatchMovementControls canUndo={movement.canUndo} isSubmitting={actionsDisabled} undo={undoArmyChange}
      reviewLastAttack={feedback.hasResult ? feedback.review : undefined} />;
    if (opening.combat) {
      return <MatchCombatControls isExpanded={isExpanded} isCombatTurn={canAttack} isSubmitting={actionsDisabled}
        hasAttackResult={feedback.hasResult} onBeginMovement={startMovement}
        onViewLastAttack={feedback.review} />;
    }
    if (canChooseColor) return <MatchColorPicker claimedColors={claimedColors} isSubmitting={isSubmitting} onChoose={chooseColor} />;
    if (!canRoll) return null;

    return (
      <Button type='button' size='lg' onClick={roll} disabled={isSubmitting}>
        {t(isSubmitting ? 'rolling' : 'roll')}
      </Button>
    );
  }

  const status = getStatus();
  const reinforcementSources = canPlace ? placement.remainingSources : opening.reinforcements?.sources;
  const reinforcementBreakdown = reinforcementSources
    ?.filter(({ armies }) => armies > 0)
    .map((source) => source.kind === REINFORCEMENT_SOURCE.continent
      ? reinforcement('sources.continent', { count: source.armies, continent: continents(source.continentId) })
      : reinforcement('sources.territories', { count: source.armies }))
    .join(' · ');
  const boardSelection = canMove ? movement.boardSelection : attack.boardSelection;
  const viewerControls = renderViewerControls();
  const endTurnControl = (canAttack || canMove) && (
    <MatchEndTurnButton movedArmies={movement.hasChanges} conqueredTerritory={opening.combat?.conqueredThisTurn === true}
      isSubmitting={actionsDisabled} onFinish={finishTurn} />
  );
  const diceRoll = feedback.liveAttack && (
    <BoardDiceRoll key={feedback.liveAttack.revision} attack={feedback.liveAttack}
      isRolling={feedback.isRolling} playerColors={playerColors} />
  );
  const attackTray = (
    <MatchAttackTray attack={feedback.reviewedAttack} memberId={memberId} players={players}
      isExpanded={isExpanded} onDismiss={feedback.dismiss} />
  );
  const showMissionInitially = canRoll && !opening.rolls.some((roll) => roll.memberId === memberId);
  const missionControl = viewerMission && !isChoosingColors && (
    <MatchMissionNotice key={memberId} mission={viewerMission} showInitially={showMissionInitially} />
  );

  return (
    <div data-board-expanded={isExpanded || undefined}
      className={cn('group/board min-w-0', isExpanded && 'fixed inset-x-0 top-0 z-40 h-dvh')}>
      <MatchTable players={players} memberId={memberId} isExpanded={isExpanded} status={status}
        statusDetail={feedback.isRolling ? undefined : reinforcementBreakdown}
        board={
          <BoardViewport aspectRatio={width / height} isExpanded={isExpanded}
            onToggleExpand={() => setIsExpanded((expanded) => !expanded)}>
            <BoardMap ref={boardRef} artwork={artwork} territories={boardTerritories} playerColors={playerColors}
              selection={boardSelection} reinforcementTargets={placement.targets} attack={feedback.highlightedAttack}
              movementRoute={canMove ? movement.route : undefined}
              onAdjustArmies={placement.adjustArmies} />
          </BoardViewport>
        }
        attackTray={attackTray}
        hasVisibleAttack={feedback.reviewedAttack !== null}
        diceRoll={diceRoll}
        legend={legend}
        missionControl={missionControl}
        viewerControls={viewerControls}
        endTurnControl={endTurnControl}
      />
      {attack.preview && (
        <MatchAttackDialog attack={attack.preview} players={players} isSubmitting={isSubmitting}
          onConfirm={attack.confirmAttack} onDismiss={attack.dismissDialog} />
      )}
    </div>
  );
}
