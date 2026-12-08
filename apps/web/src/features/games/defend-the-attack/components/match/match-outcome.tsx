import { useTranslations } from 'next-intl';
import type { RefObject } from 'react';

import { MATCH_OUTCOME, type MatchOutcomeDialog as MatchOutcomeDialogState } from '../../hooks/match/use-match-outcome';
import { MatchOutcomeDialog } from './match-outcome-dialog';

type MatchOutcomeProps = {
  dialog: MatchOutcomeDialogState;
  /** Receives focus when the dialog closes. */
  statusRef: RefObject<HTMLParagraphElement | null>;
  onReturnToMap?: () => void;
};

/** Announces the viewer's victory or elimination, then returns focus to the match status. */
export function MatchOutcome({ dialog, statusRef, onReturnToMap }: MatchOutcomeProps) {
  const victory = useTranslations('DefendTheAttack.victory');
  const elimination = useTranslations('DefendTheAttack.elimination');

  function focusStatus(event: Event) {
    if (!statusRef.current) return;

    event.preventDefault();
    statusRef.current.focus({ preventScroll: true });
  }

  if (dialog.kind === MATCH_OUTCOME.victory) {
    return (
      <MatchOutcomeDialog key={dialog.kind} open={dialog.open} title={dialog.title} description={dialog.description}
        returnLabel={victory('backToMap')} exitLabel={victory('exit')} onDismiss={dialog.dismiss}
        onReturnToMap={onReturnToMap} onCloseAutoFocus={focusStatus} />
    );
  }

  return (
    <MatchOutcomeDialog key={dialog.kind} open={dialog.open} title={elimination('title')} description={elimination('description')}
      returnLabel={elimination('continueWatching')} exitLabel={elimination('exit')} onDismiss={dialog.dismiss}
      onCloseAutoFocus={focusStatus} />
  );
}
