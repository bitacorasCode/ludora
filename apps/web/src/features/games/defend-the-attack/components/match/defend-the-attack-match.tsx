'use client';

import { useTranslations } from 'next-intl';
import { type ReactNode, useRef, useState } from 'react';

import { Button } from '@/components/ui';
import { cn } from '@/lib/utils';

import { useArmyMovement } from '../../hooks/use-army-movement';
import { useAttackFeedback } from '../../hooks/use-attack-feedback';
import { useMatchAttack } from '../../hooks/use-match-attack';
import { useMatchSeatPlayers } from '../../hooks/use-match-seat-players';
import { useMatchState } from '../../hooks/use-match-state';
import { useMatchStatusText } from '../../hooks/use-match-status-text';
import { useReinforcementPlacement } from '../../hooks/use-reinforcement-placement';
import { useTerritorySelection } from '../../hooks/use-territory-selection';
import type { DefendTheAttackRoom } from '../../types';
import { BoardViewport } from '../board-viewport';
import { BoardMap } from '../map/board-map';
import type { BoardArtwork } from '../map/board-map-config';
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
  legend: ReactNode;
};

export function DefendTheAttackMatch({ roomId, room, artwork, legend }: DefendTheAttackMatchProps) {
  const t = useTranslations('DefendTheAttack.opening');
  const [isExpanded, setIsExpanded] = useState(false);
  const boardRef = useRef<SVGSVGElement>(null);
  const match = useMatchState(roomId, room);
  const {
    opening, memberId, viewerMission, canChooseColor, canPlace, canRoll, canAttack, canMove, isSubmitting,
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

  function toggleBoard() {
    setIsExpanded((expanded) => !expanded);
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

  const boardSelection = canMove ? movement.boardSelection : attack.boardSelection;
  const movementRoute = canMove ? movement.route : undefined;
  const board = (
    <BoardViewport aspectRatio={width / height} isExpanded={isExpanded} onToggleExpand={toggleBoard}>
      <BoardMap ref={boardRef} artwork={artwork} territories={boardTerritories} playerColors={playerColors}
        selection={boardSelection} reinforcementTargets={placement.targets} attack={feedback.highlightedAttack}
        movementRoute={movementRoute} onAdjustArmies={placement.adjustArmies} />
    </BoardViewport>
  );
  const viewerControls = renderViewerControls();
  const endTurnControl = (canAttack || canMove) && (
    <MatchEndTurnButton movedArmies={movement.hasChanges} conqueredTerritory={opening.combat?.conqueredThisTurn === true}
      isSubmitting={actionsDisabled} onFinish={finishTurn} />
  );
  const diceRoll = feedback.liveAttack && (
    <BoardDiceRoll key={feedback.liveAttack.revision} attack={feedback.liveAttack}
      isRolling={feedback.isRolling} playerColors={playerColors} />
  );
  const showMissionInitially = canRoll && !opening.rolls.some((roll) => roll.memberId === memberId);
  const missionControl = viewerMission && !isChoosingColors && (
    <MatchMissionNotice key={memberId} mission={viewerMission} showInitially={showMissionInitially} />
  );
  const viewerTools = (
    <div className='flex flex-wrap items-center gap-2'>
      {missionControl}
      <MatchCards hand={opening.cards.hand} stockCount={opening.cards.stockCount} artwork={artwork.territories} />
    </div>
  );

  return (
    <div data-board-expanded={isExpanded || undefined}
      className={cn('group/board min-w-0', isExpanded && 'fixed inset-x-0 top-0 z-40 h-dvh')}>
      <MatchTable players={players} memberId={memberId} isExpanded={isExpanded} status={status}
        statusDetail={statusDetail}
        board={board}
        reviewedAttack={feedback.reviewedAttack}
        onDismissAttackReview={feedback.dismiss}
        diceRoll={diceRoll}
        legend={legend}
        viewerTools={viewerTools}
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
