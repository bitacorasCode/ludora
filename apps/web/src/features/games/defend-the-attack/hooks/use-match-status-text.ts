import { REINFORCEMENT_SOURCE } from '@ludora/contracts/games/defend-the-attack';
import { useTranslations } from 'next-intl';

import type { MatchSeatPlayer } from '../components/match/match-seat';
import { useMatchMissionText } from './use-match-mission-text';
import type { useMatchState } from './use-match-state';
import type { useReinforcementPlacement } from './use-reinforcement-placement';

type TerritorySelectionStatus = { hasOrigin: boolean; hasTargets: boolean };

type MatchStatusTextOptions = {
  match: Pick<ReturnType<typeof useMatchState>,
    'opening' | 'memberId' | 'viewerMission' | 'canPlace' | 'canAttack' | 'canMove' | 'canChooseColor'
    | 'isReinforcementPhase' | 'isMovementPhase'>;
  players: readonly MatchSeatPlayer[];
  placement: Pick<ReturnType<typeof useReinforcementPlacement>, 'remaining' | 'total' | 'onlyContinentBonusesRemain' | 'remainingSources'>;
  attack: TerritorySelectionStatus;
  movement: TerritorySelectionStatus;
  isChoosingColors: boolean;
  isRolling: boolean;
};

export function useMatchStatusText({
  match, players, placement, attack, movement, isChoosingColors, isRolling,
}: MatchStatusTextOptions) {
  const openingText = useTranslations('DefendTheAttack.opening');
  const combatText = useTranslations('DefendTheAttack.combat');
  const missions = useTranslations('DefendTheAttack.missions');
  const reinforcement = useTranslations('DefendTheAttack.reinforcements');
  const continents = useTranslations('DefendTheAttack.continents');
  const victory = useTranslations('DefendTheAttack.victory');
  const describeMission = useMatchMissionText(players);
  const {
    opening, memberId, viewerMission, canPlace, canAttack, canMove, canChooseColor, isReinforcementPhase, isMovementPhase,
  } = match;
  const placementId = isReinforcementPhase ? opening.combat?.turnMemberId : opening.initialPlacementMemberId;
  const placementPlayer = players.find((player) => player.memberId === placementId);

  const winningAttackIsRolling = isRolling && opening.winner?.attackRevision === opening.combat?.lastAttack?.revision;
  if (opening.winner && !winningAttackIsRolling) {
    const winner = players.find((player) => player.memberId === opening.winner?.memberId);
    const status = opening.winner.memberId === memberId
      ? victory('youWon')
      : victory('otherWon', { name: winner?.name ?? '' });
    return { status, statusDetail: victory('mission', { mission: describeMission(opening.winner.mission) }), isVictory: true as const };
  }

  function getMovementStatus(playerName: string) {
    if (!canMove) return combatText('movementOtherTurn', { name: playerName });
    if (!movement.hasOrigin) return combatText('chooseOrigin');
    return combatText(movement.hasTargets ? 'movementChooseTarget' : 'movementNoTargets');
  }

  function getCombatStatus() {
    const combatPlayer = players.find((player) => player.memberId === opening.combat?.turnMemberId);
    if (!combatPlayer) return combatText('noOpponents');
    if (isMovementPhase) return getMovementStatus(combatPlayer.name);
    if (!canAttack) return combatText('otherTurn', { name: combatPlayer.name });
    if (!attack.hasOrigin) return combatText('chooseOrigin');
    return combatText(attack.hasTargets ? 'chooseTarget' : 'noTargets');
  }

  function getStatus() {
    if (isRolling) return combatText('rolling');
    if (canPlace) {
      const message = placement.onlyContinentBonusesRemain ? 'remainingRestricted' : 'remaining';
      return reinforcement(message, { remaining: placement.remaining, total: placement.total });
    }
    if (placementPlayer && opening.reinforcements) {
      return reinforcement('otherTurn', { name: placementPlayer.name, count: opening.reinforcements.total });
    }
    if (opening.combat) return getCombatStatus();
    if (isChoosingColors) return openingText(canChooseColor ? 'chooseColor' : 'waitingForColors');
    if (!viewerMission && opening.eligibleMemberIds.includes(memberId)) return missions('dealing');
    return openingText(opening.round > 1 ? 'tie' : 'prompt');
  }

  const sources = canPlace ? placement.remainingSources : opening.reinforcements?.sources;
  const statusDetail = isRolling ? undefined : sources
    ?.filter(({ armies }) => armies > 0)
    .map((source) => source.kind === REINFORCEMENT_SOURCE.continent
      ? reinforcement('sources.continent', { count: source.armies, continent: continents(source.continentId) })
      : reinforcement(`sources.${source.kind}`, { count: source.armies }))
    .join(' · ');

  return { status: getStatus(), statusDetail, isVictory: false as const };
}
