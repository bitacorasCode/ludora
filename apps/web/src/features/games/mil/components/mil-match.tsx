'use client';

import { MIL_DRAW_SOURCE } from '@ludora/contracts/games/mil';
import { useTranslations } from 'next-intl';
import { useRef } from 'react';

import { PageTitle } from '@/components/typography';
import { Button } from '@/components/ui';

import { useDealAnimation } from '../hooks/use-deal-animation';
import { useMilMatch } from '../hooks/use-mil-match';
import { useSeatPlayers } from '../hooks/use-seat-players';
import type { MilRoom } from '../types';
import { DealtCardFlight } from './dealt-card-flight';
import { MilHand } from './mil-hand';
import { MilPiles } from './mil-piles';
import { MilSeat } from './mil-seat';

export function MilMatch({ roomId, room }: { roomId: string; room: MilRoom }) {
  const t = useTranslations('Mil');
  const catalog = useTranslations('Catalog.games.mil');
  const tableRef = useRef<HTMLDivElement>(null);
  const {
    match, memberId, isSubmitting, isFirstPlayerDraw, canDrawForFirstPlayer, canDraw, canDiscard,
    drawFirstPlayerCard, draw, discard,
  } = useMilMatch(roomId, room);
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

  function getStatus() {
    if (isFirstPlayerDraw) {
      if (match.firstPlayerDraw.round > 1) return t('status.firstPlayerTie');
      return t(canDrawForFirstPlayer ? 'status.firstPlayerPrompt' : 'status.firstPlayerWaiting');
    }
    if (isDealing) return t('status.dealing', { name: findName(match.dealerId) });
    if (canDraw) return t('status.yourDraw');
    if (canDiscard) return t('status.yourDiscard');
    return t('status.otherTurn', { name: findName(match.turn?.memberId) });
  }

  function getLastDrawNote() {
    const { lastDraw } = match;
    if (!lastDraw) return null;

    const name = findName(lastDraw.memberId);
    return lastDraw.source === MIL_DRAW_SOURCE.stock
      ? t('lastDraw.stock', { name })
      : t('lastDraw.discardPile', { name, count: lastDraw.cardCount });
  }

  const lastDrawNote = getLastDrawNote();

  return (
    <div ref={tableRef} className='grid min-w-0 gap-6' aria-label={t('label')} role='group'>
      <PageTitle className='text-3xl sm:text-4xl'>{catalog('title')}</PageTitle>
      <p role='status' className='text-center text-sm font-medium text-muted-foreground'>{getStatus()}</p>
      {opponents.length > 0 && (
        <ul role='list' className='flex flex-wrap justify-center gap-x-8 gap-y-4'>
          {opponents.map((player) => <li key={player.memberId} className='min-w-0'><MilSeat player={player} /></li>)}
        </ul>
      )}
      {!isFirstPlayerDraw && (
        <div className='grid justify-items-center gap-2 rounded-xl border border-border bg-muted/40 px-4 py-5'>
          <MilPiles stockCount={stockCount} discardPile={discardPile} canDraw={canDraw && !isDealing}
            isSubmitting={isSubmitting} onDraw={draw} />
          {lastDrawNote && <p className='text-center text-xs text-muted-foreground'>{lastDrawNote}</p>}
        </div>
      )}
      {viewer && (
        <MilSeat player={viewer} showHandBacks={false}>
          {canDrawForFirstPlayer && (
            <Button type='button' size='lg' onClick={drawFirstPlayerCard} disabled={isSubmitting}>
              {t(isSubmitting ? 'firstPlayer.drawing' : 'firstPlayer.draw')}
            </Button>
          )}
          {!isFirstPlayerDraw && (
            <MilHand cards={hand} drawnCardIds={match.drawnCardIds} canDiscard={canDiscard && !isDealing}
              isSubmitting={isSubmitting} onDiscard={discard} />
          )}
        </MilSeat>
      )}
      {deal.flights.map((flight) => (
        <DealtCardFlight key={flight.index} memberId={flight.memberId} tableRef={tableRef} onArrive={deal.arrive} />
      ))}
    </div>
  );
}
