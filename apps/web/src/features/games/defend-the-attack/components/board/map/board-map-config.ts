import boardArtwork from '../../../board-artwork.json';

/**
 * Paths and positions for the map, labels, routes, and territory cards. Client modules
 * import it, so it ships in a cached script instead of every server-rendered payload.
 */
export const BOARD_ARTWORK = boardArtwork;

export type BoardArtwork = typeof BOARD_ARTWORK;

/** The `board-*` theme tokens from `globals.css`, for SVG attributes. */
export const BOARD_COLORS = {
  paper: 'var(--color-defend-board-paper)',
  ink: 'var(--color-defend-board-ink)',
  accent: 'var(--color-defend-board-accent)',
  grid: 'var(--color-defend-board-grid)',
  label: 'var(--color-defend-board-label)',
  route: 'var(--color-defend-board-route)',
  leader: 'var(--color-defend-board-leader)',
  troopRim: 'var(--color-defend-board-troop-rim)',
} as const;

export const NEIGHBOR_STROKE = BOARD_COLORS.accent;
export const SELECTION_STROKE = BOARD_COLORS.ink;
export const MUTED_OPACITY = 0.4;
