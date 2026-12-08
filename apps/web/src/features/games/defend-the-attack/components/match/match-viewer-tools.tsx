import type { DefendTheAttackScreen } from '../../hooks/use-defend-the-attack-screen';
import { CardExchangeInfo } from '../cards/card-exchange-info';
import { MatchCards } from '../cards/match-cards';
import { MatchMissionNotice } from './match-mission-notice';
import type { MatchSeatPlayer } from './match-seat';

type MatchViewerToolsProps = Pick<DefendTheAttackScreen, 'memberId' | 'mission' | 'cards'> & {
  players: readonly MatchSeatPlayer[];
};

/** The viewer's private mission and territory cards, beside their seat. */
export function MatchViewerTools({ memberId, mission, cards, players }: MatchViewerToolsProps) {
  return (
    <div className='flex flex-wrap items-center gap-2'>
      {mission && <MatchMissionNotice key={memberId} mission={mission} players={players} />}
      <div className='flex items-center gap-2'>
        <MatchCards hand={cards.hand} stockCount={cards.stockCount}
          drawnCard={cards.drawnCard} onDismissDraw={cards.dismissDrawnCard} exchange={cards.exchange} />
        <CardExchangeInfo exchangeCount={cards.exchangeCount} />
      </div>
    </div>
  );
}
