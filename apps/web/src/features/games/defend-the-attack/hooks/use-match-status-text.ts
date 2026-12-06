import { DEFEND_THE_ATTACK_MATCH_PHASE, DEFEND_THE_ATTACK_TURN_STEP, REINFORCEMENT_SOURCE } from '@ludora/contracts/games/defend-the-attack';
import { useTranslations } from 'next-intl';

import type { MatchSeatPlayer } from '../components/match/match-seat';
import { useMatchMissionText } from './use-match-mission-text';
import type { useMatchState } from './use-match-state';
import type { useReinforcementPlacement } from './use-reinforcement-placement';

type TerritorySelectionStatus = { hasOrigin: boolean; hasTargets: boolean };

type MatchStatusTextOptions = {
  match: Pick<ReturnType<typeof useMatchState>,
    'match' | 'memberId' | 'canPlace' | 'canAttack' | 'canMove' | 'canChooseColor'>;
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
  const reinforcement = useTranslations('DefendTheAttack.reinforcements');
  const continents = useTranslations('DefendTheAttack.continents');
  const victory = useTranslations('DefendTheAttack.victory');
  const describeMission = useMatchMissionText(players);
  const { match: state, memberId, canPlace, canAttack, canMove, canChooseColor } = match;
  const { turn } = state;
  const turnPlayer = players.find((player) => player.memberId === turn?.memberId);

  const winningAttackIsRolling = isRolling && state.winner?.attackRevision === state.lastAttack?.revision;
  if (state.winner && !winningAttackIsRolling) {
    const winner = players.find((player) => player.memberId === state.winner?.memberId);
    const status = state.winner.memberId === memberId
      ? victory('youWon')
      : victory('otherWon', { name: winner?.name ?? '' });
    return { status, statusDetail: victory('mission', { mission: describeMission(state.winner.mission) }), isVictory: true as const };
  }

  function getMovementStatus(playerName: string) {
    if (!canMove) return combatText('movementOtherTurn', { name: playerName });
    if (!movement.hasOrigin) return combatText('chooseOrigin');
    return combatText(movement.hasTargets ? 'movementChooseTarget' : 'movementNoTargets');
  }

  function getCombatStatus() {
    if (!turnPlayer) return combatText('noOpponents');
    if (turn?.step === DEFEND_THE_ATTACK_TURN_STEP.movement) return getMovementStatus(turnPlayer.name);
    if (!canAttack) return combatText('otherTurn', { name: turnPlayer.name });
    if (!attack.hasOrigin) return combatText('chooseOrigin');
    return combatText(attack.hasTargets ? 'chooseTarget' : 'noTargets');
  }

  function getStatus() {
    if (isRolling) return combatText('rolling');
    if (canPlace) {
      const message = placement.onlyContinentBonusesRemain ? 'remainingRestricted' : 'remaining';
      return reinforcement(message, { remaining: placement.remaining, total: placement.total });
    }
    if (turnPlayer && state.reinforcements) {
      return reinforcement('otherTurn', { name: turnPlayer.name, count: state.reinforcements.total });
    }
    if (state.phase === DEFEND_THE_ATTACK_MATCH_PHASE.turns || state.phase === DEFEND_THE_ATTACK_MATCH_PHASE.finished) {
      return getCombatStatus();
    }
    if (isChoosingColors) return openingText(canChooseColor ? 'chooseColor' : 'waitingForColors');
    return openingText(state.openingRoll.round > 1 ? 'tie' : 'prompt');
  }

  const sources = canPlace ? placement.remainingSources : state.reinforcements?.sources;
  const statusDetail = isRolling ? undefined : sources
    ?.filter(({ armies }) => armies > 0)
    .map((source) => source.kind === REINFORCEMENT_SOURCE.continent
      ? reinforcement('sources.continent', { count: source.armies, continent: continents(source.continentId) })
      : reinforcement(`sources.${source.kind}`, { count: source.armies }))
    .join(' · ');

  return { status: getStatus(), statusDetail, isVictory: false as const };
}
