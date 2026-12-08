export const FEEDBACK_PHASE = {
  hidden: 'hidden',
  rolling: 'rolling',
  revealed: 'revealed',
  reviewing: 'reviewing',
} as const;

type AttackFeedback = {
  revision: number | null;
  phase: typeof FEEDBACK_PHASE[keyof typeof FEEDBACK_PHASE];
};

type AttackFeedbackAction =
  | { type: 'attackChanged'; revision: number | null }
  | { type: 'reveal' | 'expire' | 'review' | 'dismiss'; revision: number };

export function reduceAttackFeedback(state: AttackFeedback, action: AttackFeedbackAction): AttackFeedback {
  if (action.type === 'attackChanged') {
    return { revision: action.revision, phase: action.revision === null ? FEEDBACK_PHASE.hidden : FEEDBACK_PHASE.rolling };
  }
  if (state.revision !== action.revision) return state;

  switch (action.type) {
    case 'reveal':
      return state.phase === FEEDBACK_PHASE.rolling ? { ...state, phase: FEEDBACK_PHASE.revealed } : state;
    case 'expire':
      return state.phase === FEEDBACK_PHASE.rolling || state.phase === FEEDBACK_PHASE.revealed
        ? { ...state, phase: FEEDBACK_PHASE.hidden }
        : state;
    case 'review':
      return { ...state, phase: FEEDBACK_PHASE.reviewing };
    case 'dismiss':
      return state.phase === FEEDBACK_PHASE.reviewing ? { ...state, phase: FEEDBACK_PHASE.hidden } : state;
  }
}
