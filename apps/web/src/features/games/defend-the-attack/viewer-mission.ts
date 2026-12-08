import {
  type BoardTerritory,
  DEFEND_THE_ATTACK_VICTORY_KIND,
  type DefendTheAttackMatchView,
  getActiveMission,
} from '@ludora/contracts/games/defend-the-attack';

import { DEFEND_THE_ATTACK_STAGE, type DefendTheAttackStage } from './stage';

type ViewerMissionOptions = {
  match: Pick<DefendTheAttackMatchView, 'mission' | 'winner' | 'openingRoll'>;
  memberId: string;
  stage: DefendTheAttackStage;
  /** The territories on screen, which may still show the board before an attack. */
  territories: readonly BoardTerritory[];
  isRolling: boolean;
};

/** The mission opens on its own before the viewer's first opening roll. */
export function getViewerMission({ match, memberId, stage, territories, isRolling }: ViewerMissionOptions) {
  const assigned = match.mission;
  if (!assigned) return null;

  const { winner } = match;
  const completed = winner?.memberId === memberId && winner.kind === DEFEND_THE_ATTACK_VICTORY_KIND.mission && !isRolling
    ? winner.mission
    : null;
  const hasRolled = match.openingRoll.rolls.some((roll) => roll.memberId === memberId);

  return {
    assigned,
    current: completed ?? getActiveMission(assigned, memberId, territories),
    showInitially: stage.kind === DEFEND_THE_ATTACK_STAGE.openingRoll && stage.canRoll && !hasRolled,
  };
}

export type ViewerMission = NonNullable<ReturnType<typeof getViewerMission>>;
