type DealProgress = { started: boolean; launched: number; arrived: ReadonlySet<number>; skipped: boolean };

type DealAction =
  | { type: 'start' }
  | { type: 'launch'; total: number }
  | { type: 'arrive'; index: number }
  | { type: 'skip' };

export const INITIAL_DEAL: DealProgress = { started: false, launched: 0, arrived: new Set(), skipped: false };

export function reduceDeal(progress: DealProgress, action: DealAction): DealProgress {
  if (progress.skipped) return progress;

  switch (action.type) {
    case 'start':
      return progress.started ? progress : { ...progress, started: true };
    case 'launch':
      return progress.launched < action.total ? { ...progress, launched: progress.launched + 1 } : progress;
    case 'arrive':
      if (action.index >= progress.launched || progress.arrived.has(action.index)) return progress;

      return { ...progress, arrived: new Set([...progress.arrived, action.index]) };
    case 'skip':
      return { ...progress, skipped: true };
  }
}
