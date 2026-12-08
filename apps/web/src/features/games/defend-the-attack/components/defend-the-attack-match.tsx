'use client';

import { useRef } from 'react';

import { useDefendTheAttackScreen } from '../hooks/use-defend-the-attack-screen';
import { DEFEND_THE_ATTACK_STAGE } from '../stage';
import type { DefendTheAttackRoom } from '../types';
import { MatchBoard } from './board/match-board';
import { MatchOpponents } from './match/match-opponents';
import { MatchOutcome } from './match/match-outcome';
import { MatchStatusArea } from './match/match-status-area';
import { MatchTable } from './match/match-table';
import { MatchViewerControls } from './match/match-viewer-controls';
import { MatchViewerFooter } from './match/match-viewer-footer';
import { MatchViewerTools } from './match/match-viewer-tools';
import { BoardDiceRoll } from './turn/board-dice-roll';
import { MatchAttackDialog } from './turn/match-attack-dialog';
import { MatchAttackTray } from './turn/match-attack-tray';
import { MatchEndTurnButton } from './turn/match-end-turn-button';

type DefendTheAttackMatchProps = {
  roomId: string;
  room: DefendTheAttackRoom;
};

/** Lays out the table: opponents, the board with the status over it, the viewer's seat, and the match dialogs. */
export function DefendTheAttackMatch({ roomId, room }: DefendTheAttackMatchProps) {
  const { memberId, stage, pending, view, board, seats, outcome, exchangeFeedback, mission, cards, moves } = useDefendTheAttackScreen(roomId, room);
  const statusRef = useRef<HTMLParagraphElement>(null);
  const { feedback, attack, movement } = board;
  const { isExpanded, showTerritories, boardRef, territorySelect, mapViewTrigger } = view;
  const isTurnActive = stage.kind === DEFEND_THE_ATTACK_STAGE.viewerAttack || stage.kind === DEFEND_THE_ATTACK_STAGE.viewerMovement;

  return (
    <>
      <MatchTable isExpanded={isExpanded} showTerritories={showTerritories} hasAttackReview={feedback.reviewedAttack !== null}>
        <MatchOpponents {...seats.opponents} isExpanded={isExpanded} />
        <MatchStatusArea statusRef={statusRef} status={outcome.status} statusDetail={outcome.statusDetail}
          isExpanded={isExpanded} showTerritories={showTerritories}>
          {feedback.liveAttack && (
            <BoardDiceRoll key={feedback.liveAttack.revision} attack={feedback.liveAttack}
              isRolling={feedback.isRolling} playerColors={seats.playerColors} />
          )}
          <MatchAttackTray attack={feedback.reviewedAttack} memberId={memberId} players={seats.players} onDismiss={feedback.dismiss} />
        </MatchStatusArea>
        <MatchBoard view={view} boardRef={boardRef} territorySelectRef={territorySelect} mapViewTriggerRef={mapViewTrigger} board={board} memberId={memberId} players={seats.players}
          playerColors={seats.playerColors} exchange={exchangeFeedback} />
        <MatchViewerFooter
          viewer={seats.viewer}
          isExpanded={isExpanded}
          controls={<MatchViewerControls stage={stage} pending={pending} board={board} claimedColors={seats.claimedColors}
            isExpanded={isExpanded} moves={moves} />}
          tools={!outcome.isDialogOpen && (
            <MatchViewerTools memberId={memberId} mission={mission} cards={cards} players={seats.players} />
          )}
          endTurnControl={isTurnActive && (
            <MatchEndTurnButton movedArmies={movement.hasChanges} isMovementPhase={stage.kind === DEFEND_THE_ATTACK_STAGE.viewerMovement}
              conqueredTerritory={stage.conqueredThisTurn} isSubmitting={board.isDisabled} isEndingTurn={pending.isEndingTurn}
              onFinish={moves.endTurn} />
          )}
        />
      </MatchTable>
      <p role='status' className='sr-only'>{exchangeFeedback?.announcement}</p>
      {attack.preview && (
        <MatchAttackDialog attack={attack.preview} players={seats.players} isSubmitting={pending.isSubmitting}
          isAttacking={pending.isAttacking} onConfirm={attack.confirmAttack} onDismiss={attack.dismissDialog}
          onCloseAutoFocus={showTerritories ? view.restoreTerritoryFocus : undefined} />
      )}
      {outcome.dialog && (
        <MatchOutcome dialog={outcome.dialog} statusRef={statusRef} onReturnToMap={showTerritories ? view.viewMap : undefined} />
      )}
    </>
  );
}
