'use client';

import {
  getThousandGroupProblem,
  THOUSAND_DRAW_SOURCE,
  THOUSAND_MATCH_PHASE,
  type ThousandMeld,
} from '@ludora/contracts/games/thousand';
import { useTranslations } from 'next-intl';
import { useRef } from 'react';

import { PageTitle } from '@/components/typography';
import { Button } from '@/components/ui';

import { useDealAnimation } from '../hooks/use-deal-animation';
import { useMeldSelection } from '../hooks/use-meld-selection';
import { useSeatPlayers } from '../hooks/use-seat-players';
import { useThousandMatch } from '../hooks/use-thousand-match';
import type { ThousandRoom } from '../types';
import { DealtCardFlight } from './dealt-card-flight';
import { MeldDraft } from './meld-draft';
import { PlayerMelds } from './player-melds';
import { ThousandHand } from './thousand-hand';
import { ThousandPiles } from './thousand-piles';
import { ThousandSeat } from './thousand-seat';
import { TurnActions } from './turn-actions';

export function ThousandMatch({ roomId, room }: { roomId: string; room: ThousandRoom }) {
  const t = useTranslations('Thousand');
  const catalog = useTranslations('Catalog.games.thousand');
  const tableRef = useRef<HTMLDivElement>(null);
  const {
    match, memberId, isSubmitting, isFirstPlayerDraw, canDrawForFirstPlayer, canDraw,
    isPlayStep, isFirstLap, hasLaidDown, laidDownThisTurn, canLayDownInitial, canExtend,
    drawFirstPlayerCard, draw, discard, layDownInitial, layDownGroup, addToMeld,
  } = useThousandMatch(roomId, room);
  const deal = useDealAnimation(match);
  const { isDealing } = deal;
  const players = useSeatPlayers(match)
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

  function getStatus() {
    if (match.phase === THOUSAND_MATCH_PHASE.finished) {
      return match.winnerId === memberId ? t('status.won') : t('status.otherWon', { name: findName(match.winnerId) });
    }
    if (isFirstPlayerDraw) {
      if (match.firstPlayerDraw.round > 1) return t('status.firstPlayerTie');
      return t(canDrawForFirstPlayer ? 'status.firstPlayerPrompt' : 'status.firstPlayerWaiting');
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
        getAddHandler={getAddHandler} />
    );
  }

  function renderViewerPlay() {
    return (
      <>
        {viewer && renderMelds(viewer.memberId, viewer.name)}
        {isPlaying && !hasLaidDown && (
          <MeldDraft draft={selection.draft} problems={selection.draftProblems}
            canMoveSelectionTo={selection.canMoveSelectionTo} onMoveSelectionTo={selection.moveSelectionTo}
            onReturnToHand={selection.returnToHand} blockedReason={getDraftBlockedReason()}
            isReady={selection.isDraftReady} isSubmitting={isSubmitting}
            onLayDown={() => layDownInitial(selection.draft.map((group) => group.map(({ id }) => id)), selection.resetDraft)} />
        )}
        <ThousandHand cards={selection.looseCards} selectedIds={selection.selectedSet}
          newCardIds={new Set(canPlay ? match.drawnCardIds : [])} isSelectable={isPlaying} onToggle={selection.toggle} />
        {canPlay && (
          <TurnActions selected={selection.selected} canLayDownGroups={canExtend}
            isSelectionGroup={getThousandGroupProblem(selection.selected) === null} isSubmitting={isSubmitting}
            onLayDownGroup={() => layDownGroup(selectedIds, selection.clearSelection)}
            onDiscard={() => discard(selectedIds[0], selection.clearSelection)} />
        )}
      </>
    );
  }

  const lastDrawNote = getLastDrawNote();

  return (
    <div ref={tableRef} className='grid min-w-0 gap-6' aria-label={t('label')} role='group'>
      <PageTitle className='text-3xl sm:text-4xl'>{catalog('title')}</PageTitle>
      <p role='status' className='text-center text-sm font-medium text-muted-foreground'>{getStatus()}</p>
      {opponents.length > 0 && (
        <ul role='list' className='flex flex-wrap justify-center gap-x-8 gap-y-4'>
          {opponents.map((player) => (
            <li key={player.memberId} className='min-w-0'>
              <ThousandSeat player={player}>{renderMelds(player.memberId, player.name)}</ThousandSeat>
            </li>
          ))}
        </ul>
      )}
      {!isFirstPlayerDraw && (
        <div className='grid justify-items-center gap-2 rounded-xl border border-border bg-muted/40 px-4 py-5'>
          <ThousandPiles stockCount={stockCount} discardPile={discardPile} canDraw={canDraw && !isDealing}
            isSubmitting={isSubmitting} onDraw={draw} />
          {lastDrawNote && <p className='text-center text-xs text-muted-foreground'>{lastDrawNote}</p>}
        </div>
      )}
      {viewer && (
        <ThousandSeat player={viewer} showHandBacks={false}>
          {canDrawForFirstPlayer && (
            <Button type='button' size='lg' onClick={drawFirstPlayerCard} disabled={isSubmitting}>
              {t(isSubmitting ? 'firstPlayer.drawing' : 'firstPlayer.draw')}
            </Button>
          )}
          {!isFirstPlayerDraw && renderViewerPlay()}
        </ThousandSeat>
      )}
      {deal.flights.map((flight) => (
        <DealtCardFlight key={flight.index} index={flight.index} memberId={flight.memberId}
          tableRef={tableRef} onArrive={deal.arrive} />
      ))}
    </div>
  );
}
