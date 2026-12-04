'use client';

import {
  getThousandGroupProblem,
  THOUSAND_DRAW_SOURCE,
  THOUSAND_MATCH_PHASE,
  type ThousandMeld,
} from '@ludora/contracts/games/thousand';
import { useTranslations } from 'next-intl';
import { useRef } from 'react';

import { ActionButton } from '@/components/buttons';
import { Alert } from '@/components/feedback';
import { PageTitle } from '@/components/typography';
import { Card, CardContent } from '@/components/ui';
import { MatchStatus } from '@/features/games/components/match';
import { cn } from '@/lib/utils';

import { DealtCardFlight } from '../../cards/components/dealt-card-flight';
import { useMeldSelection } from '../hooks/use-meld-selection';
import { useSeatPlayers } from '../hooks/use-seat-players';
import { useThousandDeal } from '../hooks/use-thousand-deal';
import { useThousandMatch } from '../hooks/use-thousand-match';
import { THOUSAND_MOVE } from '../moves';
import type { ThousandRoom } from '../types';
import { MeldDraft } from './meld-draft';
import { PlayerMelds } from './player-melds';
import { ThousandDock } from './thousand-dock';
import { ThousandHand } from './thousand-hand';
import { ThousandPiles } from './thousand-piles';
import { ThousandSeat } from './thousand-seat';
import { TurnActions } from './turn-actions';

export function ThousandMatch({ roomId, room }: { roomId: string; room: ThousandRoom }) {
  const t = useTranslations('Thousand');
  const catalog = useTranslations('Catalog.games.thousand');
  const tableRef = useRef<HTMLDivElement>(null);
  const {
    match, memberId, isSubmitting, isMovePending, isFirstPlayerDraw, canDrawForFirstPlayer, canDraw,
    isPlayStep, isFirstLap, hasLaidDown, laidDownThisTurn, canLayDownInitial, canExtend,
    drawFirstPlayerCard, draw, discard, layDownInitial, layDownGroup, addToMeld,
  } = useThousandMatch(roomId, room);
  const deal = useThousandDeal(match);
  const { isDealing, isWaitingToStart } = deal;
  const players = useSeatPlayers(match, isWaitingToStart)
    .map((player) => ({ ...player, handCount: deal.getDealtCount(player.memberId) ?? player.handCount }));
  const viewerIndex = players.findIndex((player) => player.memberId === memberId);
  const viewer = players[viewerIndex];
  // Opponents follow turn order, starting with the player after the viewer.
  const opponents = viewer ? [...players.slice(viewerIndex + 1), ...players.slice(0, viewerIndex)] : players;
  const findName = (id: string | null | undefined) => players.find((player) => player.memberId === id)?.name ?? '';
  // While cards fly, the first discard is still in the stock and hands fill up as cards land.
  const stockCount = isDealing ? match.stockCount + match.discardPile.length + deal.undealtCount : match.stockCount;
  const discardPile = isDealing ? [] : match.discardPile;
  const hand = match.hand.slice(0, deal.getDealtCount(memberId) ?? match.hand.length);
  const isPlaying = match.phase === THOUSAND_MATCH_PHASE.playing && !isDealing;
  const canPlay = isPlayStep && !isDealing;
  const selection = useMeldSelection(hand);
  const selectedIds = selection.selected.map(({ id }) => id);
  const isFinished = match.phase === THOUSAND_MATCH_PHASE.finished;
  const pendingDrawSource = Object.values(THOUSAND_DRAW_SOURCE)
    .find((source) => isMovePending(THOUSAND_MOVE.draw, source)) ?? null;
  const pendingMeldId = match.melds.find((meld) => isMovePending(THOUSAND_MOVE.addToMeld, meld.id))?.id ?? null;

  function getStatus() {
    if (isFirstPlayerDraw) {
      if (match.firstPlayerDraw.round > 1) return t('status.firstPlayerTie');
      return t(canDrawForFirstPlayer ? 'status.firstPlayerPrompt' : 'status.firstPlayerWaiting');
    }
    if (isWaitingToStart) {
      return match.firstPlayerId === memberId
        ? t('status.youGoFirst')
        : t('status.firstPlayerChosen', { name: findName(match.firstPlayerId) });
    }
    if (isDealing) return t('status.dealing', { name: findName(match.dealerId) });
    if (canDraw) return t('status.yourDraw');
    if (!isPlayStep) return t('status.otherTurn', { name: findName(match.turn?.memberId) });
    if (isFirstLap) return t('status.firstLap');
    if (!hasLaidDown) return t('status.layDownOrDiscard');
    return t(laidDownThisTurn ? 'status.laidDownDiscard' : 'status.extendOrDiscard');
  }

  function getLastDrawNote() {
    const { lastDraw } = match;
    if (!lastDraw || !isPlaying) return null;

    const name = findName(lastDraw.memberId);
    return lastDraw.source === THOUSAND_DRAW_SOURCE.stock
      ? t('lastDraw.stock', { name })
      : t('lastDraw.discardPile', { name, count: lastDraw.cardCount });
  }

  function getDraftBlockedReason() {
    if (isFirstLap) return t('draft.firstLap');
    if (!canLayDownInitial) return t('draft.waitForTurn');
    return null;
  }

  // Only groups the selected cards can join offer an add button.
  function getAddHandler(meld: ThousandMeld) {
    if (!canExtend || selectedIds.length === 0) return undefined;
    if (getThousandGroupProblem([...meld.cards, ...selection.selected]) !== null) return undefined;

    return () => addToMeld(meld.id, selectedIds, selection.clearSelection);
  }

  function renderMelds(playerId: string, name: string) {
    const melds = match.melds.filter((meld) => meld.memberId === playerId);
    if (!melds.length) return null;

    return (
      <PlayerMelds label={t('melds.label', { name })} melds={melds} isSubmitting={isSubmitting}
        pendingMeldId={pendingMeldId} getAddHandler={getAddHandler} />
    );
  }

  /** Beside the piles: the trios being prepared, then the viewer's groups once laid down. */
  function renderViewerTable() {
    if (!viewer) return null;
    if (hasLaidDown || isFinished) return renderMelds(viewer.memberId, viewer.name);
    if (!isPlaying) return null;

    return (
      <MeldDraft draft={selection.draft} problems={selection.draftProblems}
        canMoveSelectionTo={selection.canMoveSelectionTo} onMoveSelectionTo={selection.moveSelectionTo}
        onReturnToHand={selection.returnToHand} blockedReason={getDraftBlockedReason()}
        isReady={selection.isDraftReady} isSubmitting={isSubmitting}
        isLayingDown={isMovePending(THOUSAND_MOVE.layDownInitial)}
        onLayDown={() => layDownInitial(selection.draft.map((group) => group.map(({ id }) => id)), selection.resetDraft)} />
    );
  }

  function renderViewerActions() {
    if (canDrawForFirstPlayer) {
      return (
        <ActionButton isPending={isMovePending(THOUSAND_MOVE.firstPlayerDraw)}
          pendingText={t('firstPlayer.drawing')} disabled={isSubmitting} onClick={drawFirstPlayerCard}>
          {t('firstPlayer.draw')}
        </ActionButton>
      );
    }
    if (!canPlay) return null;

    return (
      <TurnActions selected={selection.selected} canLayDownGroups={canExtend}
        isSelectionGroup={getThousandGroupProblem(selection.selected) === null} isSubmitting={isSubmitting}
        isLayingDownGroup={isMovePending(THOUSAND_MOVE.layDownGroup)} isDiscarding={isMovePending(THOUSAND_MOVE.discard)}
        onLayDownGroup={() => layDownGroup(selectedIds, selection.clearSelection)}
        onDiscard={() => discard(selectedIds[0], selection.clearSelection)} />
    );
  }

  const lastDrawNote = getLastDrawNote();
  const viewerTable = renderViewerTable();

  return (
    <div ref={tableRef} className='grid min-w-0 gap-4' aria-label={t('label')} role='group'>
      <PageTitle className='sr-only'>{catalog('title')}</PageTitle>
      {isFinished
        ? (
          <Alert status={match.winnerId === memberId ? 'success' : 'info'}
            message={match.winnerId === memberId ? t('status.won') : t('status.otherWon', { name: findName(match.winnerId) })} />
        )
        : (
          <MatchStatus className='justify-self-center'>
            {getStatus()}
            {lastDrawNote && <span className='block text-xs font-normal text-muted-foreground'>{lastDrawNote}</span>}
          </MatchStatus>
        )}
      {opponents.length > 0 && (
        <ul role='list' className='flex flex-wrap items-start justify-center gap-x-8 gap-y-4'>
          {opponents.map((player) => (
            <li key={player.memberId} className='min-w-0'>
              <ThousandSeat player={player}>{renderMelds(player.memberId, player.name)}</ThousandSeat>
            </li>
          ))}
        </ul>
      )}
      {!isFirstPlayerDraw && (
        <div className={cn('grid items-start gap-4', viewerTable && 'lg:grid-cols-[auto_minmax(0,1fr)]')}>
          <Card size='sm' className='justify-self-center'>
            <CardContent>
              <ThousandPiles stockCount={stockCount} discardPile={discardPile} canDraw={canDraw && !isDealing}
                isSubmitting={isSubmitting} pendingSource={pendingDrawSource} onDraw={draw} />
            </CardContent>
          </Card>
          {viewerTable}
        </div>
      )}
      <ThousandDock title={catalog('title')}>
        {viewer && (
          <ThousandSeat player={viewer} showHandBacks={false} actions={renderViewerActions()}>
            {!isFirstPlayerDraw && (
              <ThousandHand cards={selection.looseCards} selectedIds={selection.selectedSet}
                newCardIds={new Set(canPlay ? match.drawnCardIds : [])} isSelectable={isPlaying}
                onToggle={selection.toggle} />
            )}
          </ThousandSeat>
        )}
      </ThousandDock>
      {deal.flights.map((flight) => (
        <DealtCardFlight key={flight.index} index={flight.index} memberId={flight.memberId}
          tableRef={tableRef} onArrive={deal.arrive} />
      ))}
    </div>
  );
}
