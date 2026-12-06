import type { BoardTerritory } from './combat.js';
import type { DefendTheAttackTerritoryId } from './map.js';
import type { ReinforcementPlacement } from './reinforcements.js';

export const TERRITORY_CARD_SYMBOL: Readonly<{ circle: 'circle'; square: 'square'; triangle: 'triangle' }>;
export type TerritoryCardSymbol = (typeof TERRITORY_CARD_SYMBOL)[keyof typeof TERRITORY_CARD_SYMBOL];
export const TERRITORY_CARD_SYMBOLS: Readonly<Record<DefendTheAttackTerritoryId, TerritoryCardSymbol>>;
export type TerritoryDeckCardId = DefendTheAttackTerritoryId | 'wild-1' | 'wild-2';
export const TERRITORY_DECK_CARD_IDS: readonly TerritoryDeckCardId[];
export function isTerritoryCard(cardId: TerritoryDeckCardId): cardId is DefendTheAttackTerritoryId;
export const TERRITORY_CARD_SET_SIZE: 3;
export function isValidTerritoryCardSet(cards: readonly TerritoryDeckCardId[]): boolean;

export const CARD_EXCHANGE_REWARDS: readonly number[];
export const CARD_EXCHANGE_REWARD_INCREASE: number;
export function getCardExchangeArmies(completedExchanges: number): number;
export function getCardExchangeTerritoryBonuses(
    cards: readonly TerritoryDeckCardId[], territories: readonly BoardTerritory[], memberId: string,
): ReinforcementPlacement[];

export type CardExchange = {
    memberId: string;
    revision: number;
    territoryBonuses: ReinforcementPlacement[];
};
