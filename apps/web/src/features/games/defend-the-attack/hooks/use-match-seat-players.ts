import {
  type BoardTerritory,
  DEFEND_THE_ATTACK_COLORS,
  DEFEND_THE_ATTACK_MATCH_PHASE,
  type DefendTheAttackMatchView,
} from '@ludora/contracts/games/defend-the-attack';
import { useTranslations } from 'next-intl';

import type { MatchSeatPlayer } from '../components/match/match-seat';

export function useMatchSeatPlayers(match: DefendTheAttackMatchView, visibleTerritories: readonly BoardTerritory[]) {
  const colors = useTranslations('DefendTheAttack.opening.colors');
  const guests = useTranslations('Rooms.members');
  const territoryCounts = new Map<string, number>();

  for (const { memberId } of visibleTerritories) {
    territoryCounts.set(memberId, (territoryCounts.get(memberId) ?? 0) + 1);
  }

  const { openingRoll } = match;
  const showsOpeningRolls = match.phase === DEFEND_THE_ATTACK_MATCH_PHASE.openingRoll
    || match.phase === DEFEND_THE_ATTACK_MATCH_PHASE.initialPlacement;
  const players: MatchSeatPlayer[] = match.players.map((player) => {
    const roll = showsOpeningRolls ? openingRoll.rolls.find((entry) => entry.memberId === player.memberId) : undefined;
    const name = player.guestNumber === null
      ? player.name ?? guests('guest')
      : guests('guestAlias', { number: player.guestNumber });

    return {
      memberId: player.memberId,
      name,
      color: player.color ? DEFEND_THE_ATTACK_COLORS[player.color] : null,
      colorName: player.color ? colors(player.color) : null,
      exchangeCount: player.exchangeCount,
      territoryCount: visibleTerritories.length ? territoryCounts.get(player.memberId) ?? 0 : null,
      roll,
      eliminatedFromRoll: Boolean(roll && roll.round < openingRoll.round && !openingRoll.eligibleMemberIds.includes(player.memberId)),
    };
  });
  const playerColors = Object.fromEntries(players.flatMap(({ memberId, color }) => color ? [[memberId, color]] : []));
  const claimedColors = new Set(match.players.flatMap(({ color }) => color ? [color] : []));

  return { players, playerColors, claimedColors, isChoosingColors: claimedColors.size < players.length };
}
