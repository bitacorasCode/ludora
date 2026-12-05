import type { ReactNode } from 'react';

import { MatchSeat, type MatchSeatPlayer } from './match-seat';
import { OpeningSeatDie } from './opening-seat-die';

type MatchViewerFooterProps = {
  viewer?: MatchSeatPlayer;
  tools: ReactNode;
  controls: ReactNode;
  endTurnControl: ReactNode;
};

export function MatchViewerFooter({ viewer, tools, controls, endTurnControl }: MatchViewerFooterProps) {
  if (!viewer && !tools && !endTurnControl) return null;

  return (
    <div data-has-end-turn={Boolean(endTurnControl) || undefined}
      className='match-table-footer col-span-full grid w-full min-w-0 gap-x-2'>
      {viewer && (
        <div className='match-table-viewer min-w-0 max-w-full justify-self-center'>
          <div className='match-table-toolbar flex min-h-10 min-w-0 max-w-full items-center justify-self-center gap-2 [&_button]:pointer-events-auto'>
            {controls}
            <OpeningSeatDie roll={viewer.roll} playerName={viewer.name} eliminatedFromRoll={viewer.eliminatedFromRoll} />
          </div>
          <MatchSeat player={viewer} position='viewer' className='match-table-viewer-seat' />
        </div>
      )}
      {tools && (
        <div className='match-table-tools pointer-events-auto justify-self-start'>
          {tools}
        </div>
      )}
      {endTurnControl && (
        <div className='match-table-end-turn min-w-0 max-w-full justify-self-end'>{endTurnControl}</div>
      )}
    </div>
  );
}
