import { DEFEND_THE_ATTACK_TURN_STEP, DEFEND_THE_ATTACK_VICTORY_KIND, type DefendTheAttackMatchView, REINFORCEMENT_SOURCE } from '@ludora/contracts/games/defend-the-attack';
import { useTranslations } from 'next-intl';

import type { MatchSeatPlayer } from '../../components/match/match-seat';
import { findPlayer } from '../../components/match/match-seats';
import { DEFEND_THE_ATTACK_STAGE, type DefendTheAttackStage } from '../../stage';
import type { useReinforcementPlacement } from '../turn/use-reinforcement-placement';
import { useMatchMissionText } from './use-match-mission-text';

type TerritorySelectionStatus = { hasOrigin: boolean; hasTargets: boolean };

type MatchStatusTextOptions = {
  stage: DefendTheAttackStage;
  match: Pick<DefendTheAttackMatchView, 'lastAttack' | 'reinforcements'>;
  memberId: string;
  players: readonly MatchSeatPlayer[];
  placement: Pick<ReturnType<typeof useReinforcementPlacement>, 'remaining' | 'total' | 'onlyContinentBonusesRemain' | 'remainingSources'>;
  attack: TerritorySelectionStatus;
  movement: TerritorySelectionStatus;
  isRolling: boolean;
};

/** Shows the winner only once the winning dice have settled. */
export function useMatchStatusText({
  stage, match, memberId, players, placement, attack, movement, isRolling,
}: MatchStatusTextOptions) {
  const openingText = useTranslations('DefendTheAttack.opening');
  const combatText = useTranslations('DefendTheAttack.combat');
  const reinforcement = useTranslations('DefendTheAttack.reinforcements');
  const continents = useTranslations('DefendTheAttack.continents');
  const victory = useTranslations('DefendTheAttack.victory');
  const describeMission = useMatchMissionText(players);

  function findName(playerId: string) {
    return findPlayer(players, playerId)?.name ?? '';
  }

  const winner = stage.kind === DEFEND_THE_ATTACK_STAGE.finished ? stage.winner : null;
  const winningAttackIsRolling = isRolling && winner?.attackRevision === match.lastAttack?.revision;
  if (winner && !winningAttackIsRolling) {
    const status = winner.memberId === memberId ? victory('youWon') : victory('otherWon', { name: findName(winner.memberId) });
    const statusDetail = winner.kind === DEFEND_THE_ATTACK_VICTORY_KIND.mission
      ? victory('mission', { mission: describeMission(winner.mission) })
      : victory('worldDomination');
    return { status, statusDetail, isVictory: true as const };
  }

  function getSelectionStatus({ hasOrigin, hasTargets }: TerritorySelectionStatus, targetKey: string, noTargetsKey: string) {
    if (!hasOrigin) return combatText('chooseOrigin');
    return combatText(hasTargets ? targetKey : noTargetsKey);
  }

  function getStatus() {
    if (isRolling) return combatText('rolling');

    switch (stage.kind) {
      case DEFEND_THE_ATTACK_STAGE.chooseColor:
        return openingText('chooseColor');
      case DEFEND_THE_ATTACK_STAGE.waitingForColors:
        return openingText('waitingForColors');
      case DEFEND_THE_ATTACK_STAGE.openingRoll:
        return openingText(stage.isTie ? 'tie' : 'prompt');
      case DEFEND_THE_ATTACK_STAGE.viewerPlacement:
        return reinforcement(placement.onlyContinentBonusesRemain ? 'remainingRestricted' : 'remaining', {
          remaining: placement.remaining, total: placement.total,
        });
      case DEFEND_THE_ATTACK_STAGE.otherPlacement:
        return reinforcement('otherTurn', { name: findName(stage.playerId), count: stage.armies });
      case DEFEND_THE_ATTACK_STAGE.viewerAttack:
        return getSelectionStatus(attack, 'chooseTarget', 'noTargets');
      case DEFEND_THE_ATTACK_STAGE.viewerMovement:
        return getSelectionStatus(movement, 'movementChooseTarget', 'movementNoTargets');
      case DEFEND_THE_ATTACK_STAGE.otherTurn: {
        const key = stage.step === DEFEND_THE_ATTACK_TURN_STEP.movement ? 'movementOtherTurn' : 'otherTurn';
        return combatText(key, { name: findName(stage.playerId) });
      }
      case DEFEND_THE_ATTACK_STAGE.finished:
        return victory('finished');
    }
  }

  const sources = stage.kind === DEFEND_THE_ATTACK_STAGE.viewerPlacement ? placement.remainingSources : match.reinforcements?.sources;
  const statusDetail = isRolling ? undefined : sources
    ?.filter(({ armies }) => armies > 0)
    .map((source) => source.kind === REINFORCEMENT_SOURCE.continent
      ? reinforcement('sources.continent', { count: source.armies, continent: continents(source.continentId) })
      : reinforcement(`sources.${source.kind}`, { count: source.armies }))
    .join(' · ');

  return { status: getStatus(), statusDetail, isVictory: false as const };
}
