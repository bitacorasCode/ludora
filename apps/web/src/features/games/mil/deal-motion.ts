// The deal animation flies card backs from the stock to each seat. Components
// mark those points with the `data-mil-deal-source` and `data-mil-deal-target`
// attributes.
export const DEAL_SOURCE_SELECTOR = '[data-mil-deal-source]';

export function getDealTargetSelector(memberId: string) {
  return `[data-mil-deal-target="${memberId}"]`;
}

/** Time between two cards leaving the stock. */
export const DEAL_INTERVAL_MS = 70;
/** Time each card spends in the air. */
export const DEAL_FLIGHT_MS = 450;
/** Small random tilt that makes thrown cards look less mechanical. */
export const DEAL_MAX_TILT_DEGREES = 18;

export function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
