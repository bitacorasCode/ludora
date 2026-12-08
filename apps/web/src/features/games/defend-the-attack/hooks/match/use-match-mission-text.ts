import { DEFEND_THE_ATTACK_MISSION_KIND, type DefendTheAttackMission,INITIAL_TERRITORY_ARMIES } from '@ludora/contracts/games/defend-the-attack';
import { useTranslations } from 'next-intl';

import type { MatchSeatPlayer } from '../../components/match/match-seat';
import { findPlayer } from '../../components/match/match-seats';

export function useMatchMissionText(players: readonly MatchSeatPlayer[]) {
  const t = useTranslations('DefendTheAttack.missions');
  const continents = useTranslations('DefendTheAttack.continents');
  const colors = useTranslations('DefendTheAttack.opening.colors');

  return (mission: DefendTheAttackMission) => {
    switch (mission.kind) {
      case DEFEND_THE_ATTACK_MISSION_KIND.continents: {
        const [first, second] = mission.continents;
        return t(mission.needsThirdContinent ? 'continentsWithThird' : 'continents', {
          first: continents(first), second: continents(second),
        });
      }
      case DEFEND_THE_ATTACK_MISSION_KIND.elimination: {
        const color = colors(mission.targetColor);
        const player = findPlayer(players, mission.targetMemberId);
        return player ? t('eliminationPlayer', { name: player.name, color }) : t('elimination', { color });
      }
      case DEFEND_THE_ATTACK_MISSION_KIND.territories:
        return mission.minimumArmies === INITIAL_TERRITORY_ARMIES
          ? t('territories', { count: mission.count })
          : t('reinforcedTerritories', { count: mission.count, armies: mission.minimumArmies });
    }
  };
}
