import type { MatchAttackResult } from '@ludora/contracts/games/defend-the-attack';
import { useEffect, useReducer } from 'react';

import { MILLISECONDS_PER_SECOND } from '@/lib/time';

import { getDiceRollDurationMs } from '../dice-motion';
import { FEEDBACK_PHASE, reduceAttackFeedback } from './attack-feedback-reducer';

const ATTACK_RESULT_DURATION_MS = 6 * MILLISECONDS_PER_SECOND;

export function useAttackFeedback(lastAttack: MatchAttackResult | null) {
  const revision = lastAttack?.revision ?? null;
  const [feedback, dispatch] = useReducer(reduceAttackFeedback, { revision, phase: FEEDBACK_PHASE.hidden });

  if (feedback.revision !== revision) dispatch({ type: 'attackChanged', revision });

  const isRolling = feedback.phase === FEEDBACK_PHASE.rolling;
  const liveAttack = isRolling || feedback.phase === FEEDBACK_PHASE.revealed ? lastAttack : null;
  const reviewedAttack = feedback.phase === FEEDBACK_PHASE.reviewing ? lastAttack : null;
  const liveRevision = liveAttack?.revision;

  useEffect(() => {
    if (liveRevision === undefined) return;

    const reveal = window.setTimeout(() => dispatch({ type: 'reveal', revision: liveRevision }), getDiceRollDurationMs());
    const hide = window.setTimeout(() => dispatch({ type: 'expire', revision: liveRevision }), ATTACK_RESULT_DURATION_MS);

    return () => {
      window.clearTimeout(reveal);
      window.clearTimeout(hide);
    };
  }, [liveRevision]);

  function dismiss() {
    if (revision !== null) dispatch({ type: 'dismiss', revision });
  }

  function review() {
    if (revision !== null) dispatch({ type: 'review', revision });
  }

  return {
    liveAttack, reviewedAttack, isRolling, hasResult: lastAttack !== null, dismiss, review,
    highlightedAttack: reviewedAttack ?? (isRolling ? null : liveAttack),
  };
}
