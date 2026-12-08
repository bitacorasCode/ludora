import type boardArtwork from '../../board-artwork.json';

export type BoardArtwork = typeof boardArtwork;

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
