import type { CardExchange } from '@ludora/contracts/games/defend-the-attack';
import { useFormatter, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

import { MILLISECONDS_PER_SECOND } from '@/lib/time';

import type { MatchSeatPlayer } from '../../components/match/match-seat';
import { findPlayer } from '../../components/match/match-seats';
import { useTerritoryName } from '../board/use-territory-name';

const CARD_EXCHANGE_FEEDBACK_DURATION_MS = 3 * MILLISECONDS_PER_SECOND;

export function useCardExchangeFeedback(exchange: CardExchange | null, players: readonly MatchSeatPlayer[]) {
  const t = useTranslations('DefendTheAttack.cardExchange');
  const territoryName = useTerritoryName();
  const format = useFormatter();
  const revision = exchange?.revision;
  const [feedback, setFeedback] = useState({ revision, visible: false });

  if (feedback.revision !== revision) {
    setFeedback({ revision, visible: Boolean(exchange?.territoryBonuses.length) });
  }

  useEffect(() => {
    if (!feedback.visible) return;

    const timeout = window.setTimeout(() => setFeedback({ ...feedback, visible: false }), CARD_EXCHANGE_FEEDBACK_DURATION_MS);
    return () => window.clearTimeout(timeout);
  }, [feedback]);

  if (!feedback.visible || !exchange) return null;

  const player = findPlayer(players, exchange.memberId);
  const bonuses = exchange.territoryBonuses.map(({ territoryId, armies }) =>
    t('territoryBonus', { territory: territoryName(territoryId), armies }));
  return { ...exchange, announcement: t('applied', { name: player?.name ?? '', territories: format.list(bonuses) }) };
}
