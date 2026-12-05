import { THOUSAND_DRAW_SOURCE, type ThousandLastDraw } from '@ludora/contracts/games/thousand';
import { useTranslations } from 'next-intl';

import { Alert } from '@/components/feedback';
import { MatchStatus } from '@/features/games/components/match';

import { isThousandPlayingStage, THOUSAND_STAGE, type ThousandStage } from '../stage';

type ThousandStatusProps = {
  stage: ThousandStage;
  viewerId: string;
  lastDraw: ThousandLastDraw | null;
  findName: (memberId: string | null | undefined) => string;
};

type PlayStage = Extract<ThousandStage, { kind: typeof THOUSAND_STAGE.viewerPlay }>;

function getPlayStatusKey({ isFirstLap, hasLaidDown, laidDownThisTurn }: PlayStage) {
  if (isFirstLap) return 'firstLap';
  if (!hasLaidDown) return 'layDownOrDiscard';
  return laidDownThisTurn ? 'laidDownDiscard' : 'extendOrDiscard';
}

/** Says what the match is waiting for, or who won once it ends. */
export function ThousandStatus({ stage, viewerId, lastDraw, findName }: ThousandStatusProps) {
  const t = useTranslations('Thousand');

  if (stage.kind === THOUSAND_STAGE.finished) {
    const isWinner = stage.winnerId === viewerId;

    return (
      <Alert status={isWinner ? 'success' : 'info'}
        message={isWinner ? t('status.won') : t('status.otherWon', { name: findName(stage.winnerId) })} />
    );
  }

  function getStatus() {
    switch (stage.kind) {
      case THOUSAND_STAGE.firstPlayerDraw:
        if (stage.isTie) return t('status.firstPlayerTie');
        return t(stage.canDraw ? 'status.firstPlayerPrompt' : 'status.firstPlayerWaiting');
      case THOUSAND_STAGE.firstPlayerReveal:
        return stage.firstPlayerId === viewerId
          ? t('status.youGoFirst')
          : t('status.firstPlayerChosen', { name: findName(stage.firstPlayerId) });
      case THOUSAND_STAGE.dealing:
        return t('status.dealing', { name: findName(stage.dealerId) });
      case THOUSAND_STAGE.viewerDraw:
        return t('status.yourDraw');
      case THOUSAND_STAGE.viewerPlay:
        return t(`status.${getPlayStatusKey(stage)}`);
      case THOUSAND_STAGE.otherTurn:
        return t('status.otherTurn', { name: findName(stage.playerId) });
    }
  }

  function getLastDrawNote() {
    if (!lastDraw || !isThousandPlayingStage(stage)) return null;

    const name = findName(lastDraw.memberId);
    return lastDraw.source === THOUSAND_DRAW_SOURCE.stock
      ? t('lastDraw.stock', { name })
      : t('lastDraw.discardPile', { name, count: lastDraw.cardCount });
  }

  const lastDrawNote = getLastDrawNote();

  return (
    <MatchStatus className='justify-self-center'>
      {getStatus()}
      {lastDrawNote && <span className='block text-xs font-normal text-muted-foreground'>{lastDrawNote}</span>}
    </MatchStatus>
  );
}
