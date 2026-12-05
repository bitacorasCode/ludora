import { INITIAL_TERRITORY_ARMIES, MATCH_MISSION_KIND, type MatchMission } from '@ludora/contracts/games/defend-the-attack';
import { useTranslations } from 'next-intl';

import type { MatchSeatPlayer } from '../components/match/match-seat';

export function useMatchMissionText(players: readonly MatchSeatPlayer[]) {
  const t = useTranslations('DefendTheAttack.missions');
  const continents = useTranslations('DefendTheAttack.continents');
  const colors = useTranslations('DefendTheAttack.opening.colors');

  return (mission: MatchMission) => {
    switch (mission.kind) {
      case MATCH_MISSION_KIND.continents: {
        const [first, second] = mission.continents;
        return t(mission.needsThirdContinent ? 'continentsWithThird' : 'continents', {
          first: continents(first), second: continents(second),
        });
      }
      case MATCH_MISSION_KIND.elimination: {
        const color = colors(mission.targetColor);
        const player = players.find(({ memberId }) => memberId === mission.targetMemberId);
        return player ? t('eliminationPlayer', { name: player.name, color }) : t('elimination', { color });
      }
      case MATCH_MISSION_KIND.territories:
        return mission.minimumArmies === INITIAL_TERRITORY_ARMIES
          ? t('territories', { count: mission.count })
          : t('reinforcedTerritories', { count: mission.count, armies: mission.minimumArmies });
    }
  };
}
