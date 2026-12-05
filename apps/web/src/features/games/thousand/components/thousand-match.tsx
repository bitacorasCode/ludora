'use client';

import { useTranslations } from 'next-intl';
import { useRef } from 'react';

import { PageTitle } from '@/components/typography';

import { DealFlights } from '../../cards/components/deal-flights';
import { useThousandScreen } from '../hooks/use-thousand-screen';
import { THOUSAND_STAGE } from '../stage';
import type { ThousandRoom } from '../types';
import { ThousandDock } from './thousand-dock';
import { ThousandOpponents } from './thousand-opponents';
import { ThousandPiles } from './thousand-piles';
import { ThousandStatus } from './thousand-status';
import { ThousandTableCenter } from './thousand-table-center';
import { ViewerMeldArea } from './viewer-meld-area';
import { ViewerSeat } from './viewer-seat';

/** Lays out the table: status, opponents, piles beside the viewer's groups, and the viewer's dock. */
export function ThousandMatch({ roomId, room }: { roomId: string; room: ThousandRoom }) {
  const t = useTranslations('Thousand');
  const catalog = useTranslations('Catalog.games.thousand');
  const tableRef = useRef<HTMLDivElement>(null);
  const { match, memberId, turnState, stage, table, selection, pending, moves, meldControls } = useThousandScreen(roomId, room);
  const { viewer, deal } = table;

  return (
    <div ref={tableRef} className='grid min-w-0 gap-4' aria-label={t('label')} role='group'>
      <PageTitle className='sr-only'>{catalog('title')}</PageTitle>
      <ThousandStatus stage={stage} viewerId={memberId} lastDraw={match.lastDraw} findName={table.findName} />
      <ThousandOpponents opponents={table.opponents} melds={match.melds} meldControls={meldControls} />
      {stage.kind !== THOUSAND_STAGE.firstPlayerDraw && (
        <ThousandTableCenter>
          <ThousandPiles stockCount={table.stockCount} discardPile={table.discardPile}
            canDraw={stage.kind === THOUSAND_STAGE.viewerDraw} isSubmitting={pending.isSubmitting}
            pendingSource={pending.drawSource} onDraw={moves.draw} />
          {viewer && (
            <ViewerMeldArea viewer={viewer} melds={match.melds} meldControls={meldControls} stage={stage}
              turnState={turnState} selection={selection} pending={pending} onLayDown={moves.layDownDraft} />
          )}
        </ThousandTableCenter>
      )}
      <ThousandDock title={catalog('title')}>
        {viewer && (
          <ViewerSeat viewer={viewer} stage={stage} selection={selection} pending={pending} moves={moves}
            drawnCardIds={match.drawnCardIds} />
        )}
      </ThousandDock>
      <DealFlights flights={deal.flights} tableRef={tableRef} onArrive={deal.arrive} />
    </div>
  );
}
