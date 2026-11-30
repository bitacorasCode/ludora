import type { MatchAttackResult } from '@ludora/contracts/games/defend-the-attack';
import { useEffect, useState } from 'react';

import { MILLISECONDS_PER_SECOND } from '@/lib/time';

const ATTACK_RESULT_DURATION_MS = 6 * MILLISECONDS_PER_SECOND;
export const ATTACK_ROLL_DURATION_MS = 900;

export function useAttackFeedback(lastAttack: MatchAttackResult | null) {
  const [dismissedRevision, setDismissedRevision] = useState(lastAttack?.revision);
  const [reviewedRevision, setReviewedRevision] = useState<number | null>(null);
  const [revealedRevision, setRevealedRevision] = useState<number | null>(null);
  const liveAttack = lastAttack && lastAttack.revision !== dismissedRevision ? lastAttack : null;
  const reviewedAttack = lastAttack?.revision === reviewedRevision ? lastAttack : null;
  const liveRevision = liveAttack?.revision;
  const isRolling = liveRevision !== undefined && liveRevision !== revealedRevision;

  useEffect(() => {
    if (liveRevision === undefined) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const reveal = window.setTimeout(() => setRevealedRevision(liveRevision), reduceMotion ? 0 : ATTACK_ROLL_DURATION_MS);
    const hide = window.setTimeout(() => setDismissedRevision(liveRevision), ATTACK_RESULT_DURATION_MS);

    return () => {
      window.clearTimeout(reveal);
      window.clearTimeout(hide);
    };
  }, [liveRevision]);

  function dismiss() {
    setReviewedRevision(null);
  }

  function review() {
    if (!lastAttack) return;

    setDismissedRevision(lastAttack.revision);
    setReviewedRevision(lastAttack.revision);
  }

  return {
    liveAttack, reviewedAttack, isRolling, hasResult: lastAttack !== null, dismiss, review,
    highlightedAttack: reviewedAttack ?? (isRolling ? null : liveAttack),
  };
}
