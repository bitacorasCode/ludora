import { isTerritoryCard, TERRITORY_CARD_SYMBOL, TERRITORY_CARD_SYMBOLS, type TerritoryDeckCardId } from '@ludora/contracts/games/defend-the-attack';
import { useFormatter, useTranslations } from 'next-intl';

import { useTerritoryName } from '../../../hooks/use-territory-name';
import type { BoardArtwork } from '../../map/board-map-config';
import { TerritoryCardFace } from './territory-card-face';

const WILD_SYMBOLS = Object.values(TERRITORY_CARD_SYMBOL);

export function MatchTerritoryCard({ card, artwork }: { card: TerritoryDeckCardId; artwork: BoardArtwork['territories'] }) {
  const t = useTranslations('DefendTheAttack.cards');
  const territoryName = useTerritoryName();
  const format = useFormatter();
  const territory = isTerritoryCard(card) ? card : null;
  const name = territory ? territoryName(territory) : t('wild');
  const symbols = territory ? [TERRITORY_CARD_SYMBOLS[territory]] : WILD_SYMBOLS;
  const label = t('faceLabel', { name, symbols: format.list(symbols.map((symbol) => t(`symbols.${symbol}`))) });

  return <TerritoryCardFace name={name} label={label} symbols={symbols} outline={territory ? artwork[territory] : undefined} />;
}
