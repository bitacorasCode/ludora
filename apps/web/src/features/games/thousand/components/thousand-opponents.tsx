import type { ThousandMeld } from '@ludora/contracts/games/thousand';

import type { MeldAddControls } from '../meld-add-controls';
import type { ThousandSeatPlayer } from '../types';
import { PlayerMelds } from './player-melds';
import { ThousandSeat } from './thousand-seat';

type ThousandOpponentsProps = {
  opponents: ThousandSeatPlayer[];
  melds: readonly ThousandMeld[];
  meldControls: MeldAddControls;
};

/** The other players in turn order, each with their hidden hand and laid-down groups. */
export function ThousandOpponents({ opponents, melds, meldControls }: ThousandOpponentsProps) {
  if (!opponents.length) return null;

  return (
    <ul role='list' className='flex flex-wrap items-start justify-center gap-x-8 gap-y-4'>
      {opponents.map((player) => (
        <li key={player.memberId} className='min-w-0'>
          <ThousandSeat player={player}>
            <PlayerMelds memberId={player.memberId} name={player.name} melds={melds} controls={meldControls} />
          </ThousandSeat>
        </li>
      ))}
    </ul>
  );
}
