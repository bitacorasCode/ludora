import type { MatchAttackResult } from '@ludora/contracts/games/defend-the-attack';

import type { BoardArtwork } from './board-map-config';

const CONQUERED_TROOP_RING_RADIUS = 12;

type BoardAttackHighlightProps = {
  attack: MatchAttackResult;
  artwork: BoardArtwork;
  playerColors: Readonly<Record<string, string>>;
};

export function BoardAttackHighlight({ attack, artwork, playerColors }: BoardAttackHighlightProps) {
  const { fromTerritoryId, toTerritoryId, attacker, defender, conquered } = attack;
  const attackerColor = playerColors[attacker.memberId];
  const targetColor = conquered ? attackerColor : playerColors[defender.memberId];
  const { x, y } = artwork.troopPositions[toTerritoryId];

  return (
    <g aria-hidden='true' pointerEvents='none' strokeLinejoin='round'>
      <path d={artwork.territories[fromTerritoryId].path} fill='none' stroke={attackerColor}
        strokeWidth={2.5} vectorEffect='non-scaling-stroke' />
      <path d={artwork.territories[toTerritoryId].path} fill={targetColor} fillOpacity={0.32}
        stroke={targetColor} strokeWidth={3} vectorEffect='non-scaling-stroke' />
      {conquered && (
        <circle cx={x} cy={y} r={CONQUERED_TROOP_RING_RADIUS} fill='none' stroke={attackerColor} strokeWidth={2.5}
          vectorEffect='non-scaling-stroke'
          className='origin-center [transform-box:fill-box] motion-safe:animate-ping'
          style={{ animationIterationCount: 1 }} />
      )}
    </g>
  );
}
