import type { DefendTheAttackTerritoryId } from '@ludora/contracts/games/defend-the-attack';
import { useTranslations } from 'next-intl';

/** A territory's name on one line. The translations break long names for the map labels. */
export function useTerritoryName() {
  const t = useTranslations('DefendTheAttack.territories');

  return (territoryId: DefendTheAttackTerritoryId) => t(territoryId).replaceAll('\n', ' ');
}
