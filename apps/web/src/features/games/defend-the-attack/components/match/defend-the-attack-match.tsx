'use client';

import { getActiveMatchMission, MATCH_TURN_PHASE } from '@ludora/contracts/games/defend-the-attack';
import { useTranslations } from 'next-intl';
import { useRef } from 'react';

import { Button } from '@/components/ui';
import { cn } from '@/lib/utils';

import { useArmyMovement } from '../../hooks/use-army-movement';
import { useAttackFeedback } from '../../hooks/use-attack-feedback';
import { useMatchAttack } from '../../hooks/use-match-attack';
import { useMatchBoardView } from '../../hooks/use-match-board-view';
import { useMatchSeatPlayers } from '../../hooks/use-match-seat-players';
import { useMatchState } from '../../hooks/use-match-state';
import { useMatchStatusText } from '../../hooks/use-match-status-text';
import { useReinforcementPlacement } from '../../hooks/use-reinforcement-placement';
import { useTerritorySelection } from '../../hooks/use-territory-selection';
import type { DefendTheAttackRoom } from '../../types';
import { BoardViewport } from '../board-viewport';
import { ContinentBonuses } from '../continent-bonuses';
import { BoardMap } from '../map/board-map';
import type { BoardArtwork } from '../map/board-map-config';
import type { TerritoryTurn } from '../territories/territory-turn-actions';
import { TerritoryView } from '../territories/territory-view';
import { BoardDiceRoll } from './combat/board-dice-roll';
import { MatchAttackDialog } from './combat/match-attack-dialog';
import { MatchCombatControls } from './combat/match-combat-controls';
import { MatchEndTurnButton } from './combat/match-end-turn-button';
import { MatchMovementControls } from './combat/match-movement-controls';
import { MatchCards } from './match-cards';
import { MatchColorPicker } from './match-color-picker';
import { MatchMissionNotice } from './match-mission-notice';
import { MatchTable } from './match-table';
import { ReinforcementPlacementControls } from './reinforcement-placement-controls';

type DefendTheAttackMatchProps = {
  roomId: string;
  room: DefendTheAttackRoom;
  artwork: BoardArtwork;
};

export function DefendTheAttackMatch({ roomId, room, artwork }: DefendTheAttackMatchProps) {
  const t = useTranslations('DefendTheAttack.opening');
  const { isExpanded, showTerritories, territorySelect, mapViewTrigger, toggleBoard, viewTerritories, viewMap, restoreTerritoryFocus } = useMatchBoardView();
  const boardRef = useRef<SVGSVGElement>(null);
  const match = useMatchState(roomId, room);
  const {
    opening, memberId, viewerMission, drawnCard, dismissDraw, canChooseColor, canPlace, canRoll, canAttack, canMove, isSubmitting,
    chooseColor, confirmPlacement, roll, confirmAttack, beginMovement, endTurn,
  } = match;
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
  const { players, playerColors, claimedColors, isChoosingColors } = useMatchSeatPlayers(opening, boardTerritories);
  const { status, statusDetail } = useMatchStatusText({
    match, players, placement, attack, movement, isChoosingColors, isRolling: feedback.isRolling,
  });
  const conqueredTerritory = opening.combat?.conqueredThisTurn === true;

  function startMovement() {
    beginMovement(selection.clearSelection);
  }

  function finishTurn() {
    endTurn(movement.hasChanges ? movement.moves : []);
  }

  function undoArmyChange() {
    const undo = canMove ? movement.undo : placement.undo;
    undo();

    if (showTerritories) {
      restoreTerritoryFocus();
      return;
    }

    if (!selection.selected) return;

    const territory = boardRef.current?.getElementById(selection.selected);
    if (territory instanceof SVGElement) territory.focus({ preventScroll: true });
  }

  function renderViewerControls() {
    if (canPlace) return <ReinforcementPlacementControls remaining={placement.remaining} canUndo={placement.canUndo}
      isSubmitting={actionsDisabled} undo={undoArmyChange} confirm={placement.confirm}
      reviewLastAttack={feedback.hasResult ? feedback.review : undefined} />;
    if (canMove) return <MatchMovementControls canUndo={movement.canUndo} isSubmitting={actionsDisabled} undo={undoArmyChange}
      reviewLastAttack={feedback.hasResult ? feedback.review : undefined} />;
    if (opening.combat) {
      return <MatchCombatControls isExpanded={isExpanded} isCombatTurn={canAttack} isSubmitting={actionsDisabled}
        hasAttackResult={feedback.hasResult} conqueredTerritory={conqueredTerritory} onBeginMovement={startMovement}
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

  const boardSelection = canMove ? movement.boardSelection : attack.boardSelection;
  const movementRoute = canMove ? movement.route : undefined;

  function getTerritoryTurn(): TerritoryTurn | null {
    if (actionsDisabled) return null;
    if (canPlace) return { phase: MATCH_TURN_PHASE.reinforcements, adjustArmies: placement.adjustArmies, canAdjust: placement.canAdjust };
    if (!canAttack && !canMove) return null;

    const activeSelection = canMove ? movement : attack;
    return {
      phase: canMove ? MATCH_TURN_PHASE.movement : MATCH_TURN_PHASE.attack,
      origin: activeSelection.hasOrigin ? boardSelection.selected : null,
      targets: activeSelection.hasOrigin ? boardSelection.neighbors : new Set(),
      selectOrigin: canMove ? movement.selectOrigin : boardSelection.selectTerritory,
      selectDestination: boardSelection.selectTerritory,
    };
  }

  const bonuses = <ContinentBonuses artwork={artwork.continents} />;
  const board = showTerritories ? (
    <TerritoryView territories={boardTerritories} players={players} memberId={memberId} turn={getTerritoryTurn()}
      territorySelect={territorySelect} onShowMap={viewMap} bonuses={bonuses} />
  ) : (
    <BoardViewport aspectRatio={width / height} isExpanded={isExpanded} onToggleExpand={toggleBoard}
      onViewTerritories={viewTerritories} viewTrigger={mapViewTrigger} bonuses={isExpanded ? undefined : bonuses}>
      <BoardMap ref={boardRef} artwork={artwork} territories={boardTerritories} playerColors={playerColors}
        selection={boardSelection} reinforcementTargets={placement.targets} attack={feedback.highlightedAttack}
        movementRoute={movementRoute} onAdjustArmies={placement.adjustArmies} />
    </BoardViewport>
  );
  const viewerControls = renderViewerControls();
  const endTurnControl = (canAttack || canMove) && (
    <MatchEndTurnButton movedArmies={movement.hasChanges} isMovementPhase={canMove} conqueredTerritory={conqueredTerritory}
      isSubmitting={actionsDisabled} onFinish={finishTurn} />
  );
  const diceRoll = feedback.liveAttack && (
    <BoardDiceRoll key={feedback.liveAttack.revision} attack={feedback.liveAttack}
      isRolling={feedback.isRolling} playerColors={playerColors} />
  );
  const showMissionInitially = canRoll && !opening.rolls.some((roll) => roll.memberId === memberId);
  const completedMission = opening.winner?.memberId === memberId && !feedback.isRolling ? opening.winner.mission : null;
  const currentMission = viewerMission && (completedMission ?? getActiveMatchMission(viewerMission, memberId, boardTerritories));
  const missionControl = viewerMission && currentMission && !isChoosingColors && (
    <MatchMissionNotice key={memberId} assignedMission={viewerMission} currentMission={currentMission}
      players={players} showInitially={showMissionInitially} />
  );
  const viewerTools = (
    <div className='flex flex-wrap items-center gap-2'>
      {missionControl}
      <MatchCards hand={opening.cards.hand} stockCount={opening.cards.stockCount} artwork={artwork.territories}
        drawnCard={drawnCard} onDismissDraw={dismissDraw} />
    </div>
  );

  return (
    <div data-board-expanded={isExpanded || undefined}
      className={cn('group/board min-w-0', isExpanded && 'fixed inset-x-0 top-0 z-40 h-dvh')}>
      <MatchTable players={players} memberId={memberId} isExpanded={isExpanded} showTerritories={showTerritories} status={status}
        statusDetail={statusDetail}
        board={board}
        reviewedAttack={feedback.reviewedAttack}
        onDismissAttackReview={feedback.dismiss}
        diceRoll={diceRoll}
        expandedBonuses={isExpanded ? bonuses : null}
        viewerTools={viewerTools}
        viewerControls={viewerControls}
        endTurnControl={endTurnControl}
      />
      {attack.preview && (
        <MatchAttackDialog attack={attack.preview} players={players} isSubmitting={isSubmitting}
          onConfirm={attack.confirmAttack} onDismiss={attack.dismissDialog}
          onCloseAutoFocus={showTerritories ? restoreTerritoryFocus : undefined} />
      )}
    </div>
  );
}
