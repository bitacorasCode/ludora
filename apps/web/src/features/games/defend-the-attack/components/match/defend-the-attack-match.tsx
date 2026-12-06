'use client';

import {
  DEFEND_THE_ATTACK_TURN_STEP,
  getActiveMission,
  getCardExchangeArmies,
} from '@ludora/contracts/games/defend-the-attack';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';

import { ActionButton } from '@/components/buttons';
import { cn } from '@/lib/utils';

import { useArmyMovement } from '../../hooks/use-army-movement';
import { useAttackFeedback } from '../../hooks/use-attack-feedback';
import { useCardExchangeFeedback } from '../../hooks/use-card-exchange-feedback';
import { useDefendTheAttackMatch } from '../../hooks/use-defend-the-attack-match';
import { useMatchAttack } from '../../hooks/use-match-attack';
import { useMatchBoardView } from '../../hooks/use-match-board-view';
import { useMatchElimination } from '../../hooks/use-match-elimination';
import { useMatchSeatPlayers } from '../../hooks/use-match-seat-players';
import { useMatchStatusText } from '../../hooks/use-match-status-text';
import { useReinforcementPlacement } from '../../hooks/use-reinforcement-placement';
import { useTerritorySelection } from '../../hooks/use-territory-selection';
import { DEFEND_THE_ATTACK_STAGE } from '../../stage';
import type { DefendTheAttackRoom } from '../../types';
import { createViewerMoves } from '../../viewer-moves';
import { BoardViewport } from '../board-viewport';
import { ContinentBonuses } from '../continent-bonuses';
import { BoardMap } from '../map/board-map';
import type { BoardArtwork } from '../map/board-map-config';
import type { TerritoryTurn } from '../territories/territory-turn-actions';
import { TerritoryView } from '../territories/territory-view';
import { CardExchangeInfo } from './cards/card-exchange-info';
import { MatchCards } from './cards/match-cards';
import { BoardDiceRoll } from './combat/board-dice-roll';
import { MatchAttackDialog } from './combat/match-attack-dialog';
import { MatchCombatControls } from './combat/match-combat-controls';
import { MatchEndTurnButton } from './combat/match-end-turn-button';
import { MatchMovementControls } from './combat/match-movement-controls';
import { MatchColorPicker } from './match-color-picker';
import { MatchMissionNotice } from './match-mission-notice';
import { MatchOutcomeDialog } from './match-outcome-dialog';
import { MatchTable } from './match-table';
import { ReinforcementPlacementControls } from './reinforcement-placement-controls';

type DefendTheAttackMatchProps = {
  roomId: string;
  room: DefendTheAttackRoom;
  artwork: BoardArtwork;
};

export function DefendTheAttackMatch({ roomId, room, artwork }: DefendTheAttackMatchProps) {
  const t = useTranslations('DefendTheAttack.opening');
  const victoryText = useTranslations('DefendTheAttack.victory');
  const eliminationText = useTranslations('DefendTheAttack.elimination');
  const { isExpanded, showTerritories, territorySelect, mapViewTrigger, toggleBoard, viewTerritories, viewMap, restoreTerritoryFocus } = useMatchBoardView();
  const boardRef = useRef<SVGSVGElement>(null);
  const statusRef = useRef<HTMLParagraphElement>(null);
  const [victoryDismissed, setVictoryDismissed] = useState(false);
  const { match, memberId, stage, pending, drawnCard, dismissDrawnCard, moves } = useDefendTheAttackMatch(roomId, room);
  const canPlace = stage.kind === DEFEND_THE_ATTACK_STAGE.viewerPlacement;
  const canAttack = stage.kind === DEFEND_THE_ATTACK_STAGE.viewerAttack;
  const canMove = stage.kind === DEFEND_THE_ATTACK_STAGE.viewerMovement;
  const selection = useTerritorySelection();
  const feedback = useAttackFeedback(match.lastAttack);
  const actionsDisabled = pending.isSubmitting || feedback.isRolling;
  const placement = useReinforcementPlacement(match, canPlace ? memberId : null,
    actionsDisabled, moves.placeReinforcements);
  const attack = useMatchAttack({
    match, memberId, isCombatTurn: canAttack && !feedback.isRolling, isSubmitting: actionsDisabled, selection, onConfirm: moves.attack,
  });
  const movement = useArmyMovement({ match, memberId, canMove, isSubmitting: actionsDisabled, selection });
  const viewerMoves = createViewerMoves(moves, { clearSelection: selection.clearSelection, movement });
  const { width, height } = artwork.frame;
  const previousTerritories = feedback.isRolling ? feedback.liveAttack?.previousTerritories : undefined;
  const currentTerritories = canMove ? movement.territories : placement.displayedTerritories;
  const boardTerritories = previousTerritories
    ? currentTerritories.map((territory) => previousTerritories.find(({ territoryId }) => territoryId === territory.territoryId) ?? territory)
    : currentTerritories;
  const { players, playerColors, claimedColors } = useMatchSeatPlayers(match, boardTerritories);
  const elimination = useMatchElimination({ match, memberId, players, feedback });
  const exchangeFeedback = useCardExchangeFeedback(match.lastExchange, players);
  const { status, statusDetail, isVictory } = useMatchStatusText({
    stage, match, memberId, players, placement, attack, movement, isRolling: feedback.isRolling,
  });
  const winningDiceAreVisible = feedback.liveAttack !== null && feedback.liveAttack.revision === match.winner?.attackRevision;
  const showVictoryDialog = isVictory && !winningDiceAreVisible && !victoryDismissed;
  const boardStatus = !isVictory && elimination.announcement ? elimination.announcement : status;
  const boardStatusDetail = isVictory && elimination.announcement
    ? [statusDetail, elimination.announcement].join(' · ')
    : statusDetail;

  function dismissVictory() {
    setVictoryDismissed(true);
  }

  function focusMatchStatus(event: Event) {
    if (!statusRef.current) return;

    event.preventDefault();
    statusRef.current.focus({ preventScroll: true });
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
    const reviewLastAttack = feedback.hasResult ? feedback.review : undefined;

    switch (stage.kind) {
      case DEFEND_THE_ATTACK_STAGE.chooseColor:
        return <MatchColorPicker claimedColors={claimedColors} isSubmitting={pending.isSubmitting} onChoose={viewerMoves.chooseColor} />;
      case DEFEND_THE_ATTACK_STAGE.waitingForColors:
        return null;
      case DEFEND_THE_ATTACK_STAGE.openingRoll:
        return stage.canRoll && (
          <ActionButton size='lg' isPending={pending.isRollingOpeningDie} pendingText={t('rolling')} onClick={viewerMoves.rollOpeningDie}>
            {t('roll')}
          </ActionButton>
        );
      case DEFEND_THE_ATTACK_STAGE.viewerPlacement:
        return <ReinforcementPlacementControls remaining={placement.remaining} canUndo={placement.canUndo}
          isSubmitting={actionsDisabled} isConfirming={pending.isPlacingReinforcements} undo={undoArmyChange}
          confirm={placement.confirm} reviewLastAttack={reviewLastAttack} />;
      case DEFEND_THE_ATTACK_STAGE.viewerMovement:
        return <MatchMovementControls canUndo={movement.canUndo} isSubmitting={actionsDisabled} undo={undoArmyChange}
          reviewLastAttack={reviewLastAttack} />;
      case DEFEND_THE_ATTACK_STAGE.viewerAttack:
      case DEFEND_THE_ATTACK_STAGE.otherPlacement:
      case DEFEND_THE_ATTACK_STAGE.otherTurn:
      case DEFEND_THE_ATTACK_STAGE.finished:
        return <MatchCombatControls isExpanded={isExpanded} isCombatTurn={canAttack} isSubmitting={actionsDisabled}
          hasAttackResult={feedback.hasResult} conqueredTerritory={canAttack && stage.conqueredThisTurn}
          onBeginMovement={viewerMoves.startMovement} onViewLastAttack={feedback.review} />;
    }
  }

  const boardSelection = canMove ? movement.boardSelection : attack.boardSelection;
  const movementRoute = canMove ? movement.route : undefined;

  function getTerritoryTurn(): TerritoryTurn | null {
    if (actionsDisabled) return null;
    if (canPlace) return { phase: DEFEND_THE_ATTACK_TURN_STEP.reinforcements, adjustArmies: placement.adjustArmies, canAdjust: placement.canAdjust };
    if (!canAttack && !canMove) return null;

    const activeSelection = canMove ? movement : attack;
    return {
      phase: canMove ? DEFEND_THE_ATTACK_TURN_STEP.movement : DEFEND_THE_ATTACK_TURN_STEP.attack,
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
        exchange={exchangeFeedback} movementRoute={movementRoute} onAdjustArmies={placement.adjustArmies} />
    </BoardViewport>
  );
  const viewerControls = renderViewerControls();
  const endTurnControl = (canAttack || canMove) && (
    <MatchEndTurnButton movedArmies={movement.hasChanges} isMovementPhase={canMove} conqueredTerritory={stage.conqueredThisTurn}
      isSubmitting={actionsDisabled} isEndingTurn={pending.isEndingTurn} onFinish={viewerMoves.endTurn} />
  );
  const diceRoll = feedback.liveAttack && (
    <BoardDiceRoll key={feedback.liveAttack.revision} attack={feedback.liveAttack}
      isRolling={feedback.isRolling} playerColors={playerColors} />
  );
  const showMissionInitially = stage.kind === DEFEND_THE_ATTACK_STAGE.openingRoll && stage.canRoll
    && !match.openingRoll.rolls.some((roll) => roll.memberId === memberId);
  const completedMission = match.winner?.memberId === memberId && !feedback.isRolling ? match.winner.mission : null;
  const assignedMission = match.mission;
  const currentMission = assignedMission && (completedMission ?? getActiveMission(assignedMission, memberId, boardTerritories));
  const missionControl = assignedMission && currentMission && (
    <MatchMissionNotice key={memberId} assignedMission={assignedMission} currentMission={currentMission}
      players={players} showInitially={showMissionInitially} />
  );
  const exchangeCount = players.find((player) => player.memberId === memberId)?.exchangeCount ?? 0;
  const cardExchange = stage.kind === DEFEND_THE_ATTACK_STAGE.viewerPlacement && stage.canExchangeCards ? {
    armies: getCardExchangeArmies(exchangeCount), isPending: pending.isExchangingCards, memberId,
    territories: match.territories, submit: moves.exchangeCards,
  } : null;
  const viewerTools = !showVictoryDialog && !elimination.showDialog && (
    <div className='flex flex-wrap items-center gap-2'>
      {missionControl}
      <div className='flex items-center gap-2'>
        <MatchCards hand={match.cards.hand} stockCount={match.cards.stockCount} artwork={artwork.territories}
          drawnCard={match.winner ? null : drawnCard} onDismissDraw={dismissDrawnCard} exchange={cardExchange} />
        <CardExchangeInfo exchangeCount={exchangeCount} />
      </div>
    </div>
  );
  const outcomeDialog = isVictory ? (
    <MatchOutcomeDialog key='victory' open={showVictoryDialog} title={status} description={statusDetail}
      returnLabel={victoryText('backToMap')} exitLabel={victoryText('exit')} onDismiss={dismissVictory}
      onReturnToMap={showTerritories ? viewMap : undefined} onCloseAutoFocus={focusMatchStatus} />
  ) : !match.winner && elimination.isViewerEliminated && (
    <MatchOutcomeDialog key='elimination' open={elimination.showDialog} title={eliminationText('title')}
      description={eliminationText('description')} returnLabel={eliminationText('continueWatching')}
      exitLabel={eliminationText('exit')} onDismiss={elimination.dismiss} onCloseAutoFocus={focusMatchStatus} />
  );

  return (
    <div data-board-expanded={isExpanded || undefined}
      className={cn('group/board min-w-0', isExpanded && 'fixed inset-x-0 top-0 z-40 h-dvh')}>
      <MatchTable players={players} memberId={memberId} isExpanded={isExpanded} showTerritories={showTerritories} status={boardStatus}
        statusDetail={boardStatusDetail}
        statusRef={statusRef}
        board={board}
        reviewedAttack={feedback.reviewedAttack}
        onDismissAttackReview={feedback.dismiss}
        diceRoll={diceRoll}
        expandedBonuses={isExpanded ? bonuses : null}
        viewerTools={viewerTools}
        viewerControls={viewerControls}
        endTurnControl={endTurnControl}
      />
      <p role='status' className='sr-only'>{exchangeFeedback?.announcement}</p>
      {attack.preview && (
        <MatchAttackDialog attack={attack.preview} players={players} isSubmitting={pending.isSubmitting}
          isAttacking={pending.isAttacking}
          onConfirm={attack.confirmAttack} onDismiss={attack.dismissDialog}
          onCloseAutoFocus={showTerritories ? restoreTerritoryFocus : undefined} />
      )}
      {outcomeDialog}
    </div>
  );
}
