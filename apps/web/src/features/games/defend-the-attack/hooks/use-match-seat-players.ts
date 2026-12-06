import { MATCH_PLAYER_COLORS, type MatchOpening, type MatchTerritory } from '@ludora/contracts/games/defend-the-attack';
import { useTranslations } from 'next-intl';

import type { MatchSeatPlayer } from '../components/match/match-seat';

export function useMatchSeatPlayers(opening: MatchOpening, visibleTerritories: readonly MatchTerritory[]) {
  const colors = useTranslations('DefendTheAttack.opening.colors');
  const guests = useTranslations('Rooms.members');
  const territoryCounts = new Map<string, number>();

  for (const { memberId } of visibleTerritories) {
    territoryCounts.set(memberId, (territoryCounts.get(memberId) ?? 0) + 1);
  }

  const players: MatchSeatPlayer[] = opening.players.map((player) => {
    const roll = opening.combat ? undefined : opening.rolls.find((entry) => entry.memberId === player.memberId);
    const name = player.guestNumber === null
      ? player.name ?? guests('guest')
      : guests('guestAlias', { number: player.guestNumber });

    return {
      memberId: player.memberId,
      name,
      color: player.color ? MATCH_PLAYER_COLORS[player.color] : null,
      colorName: player.color ? colors(player.color) : null,
      exchangeCount: player.exchangeCount,
      territoryCount: visibleTerritories.length ? territoryCounts.get(player.memberId) ?? 0 : null,
      roll,
      eliminatedFromRoll: Boolean(roll && roll.round < opening.round && !opening.eligibleMemberIds.includes(player.memberId)),
    };
  });
  const playerColors = Object.fromEntries(players.flatMap(({ memberId, color }) => color ? [[memberId, color]] : []));
  const claimedColors = new Set(opening.players.flatMap(({ color }) => color ? [color] : []));

  return { players, playerColors, claimedColors, isChoosingColors: claimedColors.size < players.length };
}
