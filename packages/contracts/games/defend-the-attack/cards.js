import { DEFEND_THE_ATTACK_TERRITORY_IDS } from './map.js';

export const TERRITORY_CARD_SYMBOL = Object.freeze({ circle: 'circle', square: 'square', triangle: 'triangle' });

const { circle, square, triangle } = TERRITORY_CARD_SYMBOL;

// Each symbol appears on fourteen territory cards. The assignment is the same in every match.
export const TERRITORY_CARD_SYMBOLS = Object.freeze({
    alaska: circle,
    'algeria-nigeria': triangle,
    aral: triangle,
    argentina: circle,
    australia: triangle,
    'brazil-paraguay': square,
    california: square,
    'chile-bolivia': triangle,
    china: circle,
    chita: square,
    chukotka: triangle,
    congo: circle,
    dudinka: circle,
    egypt: square,
    germany: square,
    greenland: triangle,
    iceland: triangle,
    india: square,
    japan: triangle,
    korea: circle,
    madagascar: triangle,
    mexico: circle,
    'middle-east': square,
    moscow: circle,
    'new-york': square,
    'new-zealand': circle,
    northwest: triangle,
    norway: square,
    omsk: triangle,
    ottawa: circle,
    papua: square,
    'peru-colombia-venezuela': circle,
    quebec: square,
    siberia: circle,
    'solomon-islands': triangle,
    'south-africa': circle,
    'southwestern-europe': triangle,
    sudan: square,
    ukraine: circle,
    'united-kingdom': square,
    vancouver: triangle,
    vietnam: square,
});

const wildCards = Object.freeze(['wild-1', 'wild-2']);

export const TERRITORY_DECK_CARD_IDS = Object.freeze([...DEFEND_THE_ATTACK_TERRITORY_IDS, ...wildCards]);

export function isTerritoryCard(cardId) {
    return Object.hasOwn(TERRITORY_CARD_SYMBOLS, cardId);
}

export const TERRITORY_CARD_SET_SIZE = 3;

export function isValidTerritoryCardSet(cards) {
    if (cards.length !== TERRITORY_CARD_SET_SIZE || new Set(cards).size !== TERRITORY_CARD_SET_SIZE) return false;

    const symbols = cards.filter(isTerritoryCard).map((card) => TERRITORY_CARD_SYMBOLS[card]);
    const distinctSymbols = new Set(symbols).size;
    return distinctSymbols === 1 || distinctSymbols === symbols.length;
}

export const CARD_EXCHANGE_REWARDS = Object.freeze([4, 6, 8, 10, 12, 15, 20]);
export const CARD_EXCHANGE_REWARD_INCREASE = 5;
const CARD_EXCHANGE_TERRITORY_ARMIES = 2;

export function getCardExchangeArmies(completedExchanges) {
    const extraExchanges = completedExchanges - CARD_EXCHANGE_REWARDS.length + 1;
    return CARD_EXCHANGE_REWARDS[completedExchanges] ?? CARD_EXCHANGE_REWARDS.at(-1) + extraExchanges * CARD_EXCHANGE_REWARD_INCREASE;
}

export function getCardExchangeTerritoryBonuses(cards, territories, memberId) {
    return territories.filter((territory) => territory.memberId === memberId && cards.includes(territory.territoryId))
        .map(({ territoryId }) => ({ territoryId, armies: CARD_EXCHANGE_TERRITORY_ARMIES }));
}
