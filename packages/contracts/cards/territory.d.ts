import type { DefendTheAttackTerritoryId } from '../games/defend-the-attack.js';

export const TERRITORY_CARD_SYMBOL: Readonly<{ circle: 'circle'; square: 'square'; triangle: 'triangle' }>;
export type TerritoryCardSymbol = (typeof TERRITORY_CARD_SYMBOL)[keyof typeof TERRITORY_CARD_SYMBOL];
export const TERRITORY_CARD_SYMBOLS: Readonly<Record<DefendTheAttackTerritoryId, TerritoryCardSymbol>>;
export type TerritoryDeckCardId = DefendTheAttackTerritoryId | 'wild-1' | 'wild-2';
export const TERRITORY_DECK_CARD_IDS: readonly TerritoryDeckCardId[];
export function isTerritoryCard(cardId: TerritoryDeckCardId): cardId is DefendTheAttackTerritoryId;
export const TERRITORY_CARD_SET_SIZE: 3;
export function isValidTerritoryCardSet(cards: readonly TerritoryDeckCardId[]): boolean;
