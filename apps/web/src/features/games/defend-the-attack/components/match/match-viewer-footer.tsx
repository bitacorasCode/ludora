import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

import { OpeningSeatDie } from '../opening/opening-seat-die';
import { MatchSeat, type MatchSeatPlayer } from './match-seat';

type MatchViewerFooterProps = {
  viewer?: MatchSeatPlayer;
  isExpanded: boolean;
  tools: ReactNode;
  controls: ReactNode;
  endTurnControl: ReactNode;
};

/**
 * Lays out the viewer's controls and seat, their tools, and the end-turn button. On the
 * table the tools float in the corner; on the expanded board everything shares one bar.
 */
export function MatchViewerFooter({ viewer, isExpanded, tools, controls, endTurnControl }: MatchViewerFooterProps) {
  if (!viewer && !tools && !endTurnControl) return null;

  const hasEndTurn = Boolean(endTurnControl);
  const layout = isExpanded
    ? {
      footer: cn(
        'z-10 grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,1fr)] items-center',
        '[grid-template-areas:"toolbar_toolbar_toolbar""tools_seat_end-turn"]',
        'max-sm:[grid-template-areas:"toolbar_toolbar_toolbar""seat_seat_seat""tools_tools_end-turn"]',
      ),
      viewer: 'contents',
      toolbar: 'mb-2 [grid-area:toolbar]',
      seat: 'justify-self-center [grid-area:seat]',
      tools: '[grid-area:tools] max-sm:flex max-sm:min-h-9 max-sm:items-center',
      endTurn: '[grid-area:end-turn]',
    }
    : {
      footer: cn('items-start gap-y-2 lg:col-[2]', hasEndTurn && 'lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]'),
      viewer: cn('grid justify-items-center gap-2', hasEndTurn && 'max-lg:row-start-2 lg:col-start-2 lg:row-start-1'),
      toolbar: undefined,
      seat: undefined,
      tools: 'fixed bottom-3 left-3 z-30',
      endTurn: 'row-start-1 lg:col-start-3',
    };

  return (
    <div className={cn('col-span-full row-[footer] grid w-full min-w-0 gap-x-2', layout.footer)}>
      {viewer && (
        <div className={cn('min-w-0 max-w-full justify-self-center', layout.viewer)}>
          <div className={cn(
            'flex min-h-10 min-w-0 max-w-full items-center justify-self-center gap-2 [&_button]:pointer-events-auto',
            layout.toolbar,
          )}>
            {controls}
            <OpeningSeatDie roll={viewer.roll} playerName={viewer.name} eliminatedFromRoll={viewer.eliminatedFromRoll} />
          </div>
          <MatchSeat player={viewer} position='viewer' className={layout.seat} />
        </div>
      )}
      {tools && <div className={cn('pointer-events-auto justify-self-start', layout.tools)}>{tools}</div>}
      {endTurnControl && <div className={cn('min-w-0 max-w-full justify-self-end', layout.endTurn)}>{endTurnControl}</div>}
    </div>
  );
}
