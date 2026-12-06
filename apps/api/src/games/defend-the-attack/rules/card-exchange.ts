import { isValidTerritoryCardSet, type TerritoryDeckCardId } from '@ludora/contracts/cards/territory';
import {
    getCardExchangeArmies,
    getCardExchangeTerritoryBonuses,
    MATCH_COMBAT_ERROR_CODES,
    MATCH_TURN_PHASE,
    REINFORCEMENT_SOURCE,
} from '@ludora/contracts/games/defend-the-attack';
import { BadRequestException, ConflictException } from '@nestjs/common';

import type { DefendTheAttackMatchState } from './match-cards.js';
import { requireCurrentTurn } from './turns.js';

export function exchangeMatchCards(
    state: DefendTheAttackMatchState, memberId: string, expectedRevision: number, cardIds: readonly TerritoryDeckCardId[],
): DefendTheAttackMatchState {
    const combat = requireCurrentTurn(state, memberId, expectedRevision);
    const allocation = state.reinforcements;

    if (combat.phase !== MATCH_TURN_PHASE.reinforcements || !allocation) {
        throw new ConflictException('Cards can only be exchanged at the start of your turn.', {
            errorCode: MATCH_COMBAT_ERROR_CODES.reinforcementPhaseRequired,
        });
    }

    const alreadyExchanged = allocation.sources.some(({ kind }) => kind === REINFORCEMENT_SOURCE.cardExchange);
    if (alreadyExchanged) {
        throw new ConflictException('You already exchanged cards this turn.', { errorCode: MATCH_COMBAT_ERROR_CODES.cardExchangeUsed });
    }

    const player = state.players.find((entry) => entry.memberId === memberId);
    const hand = state.cards.hands[memberId] ?? [];
    const ownsAllCards = cardIds.every((card) => hand.includes(card));
    if (!player || !ownsAllCards || !isValidTerritoryCardSet(cardIds)) {
        throw new BadRequestException('Choose three cards from your hand with matching or different symbols.', {
            errorCode: MATCH_COMBAT_ERROR_CODES.cardExchangeInvalid,
        });
    }

    const armies = getCardExchangeArmies(player.exchangeCount);
    const territoryBonuses = getCardExchangeTerritoryBonuses(cardIds, state.territories, memberId);
    const bonusByTerritoryId = new Map(territoryBonuses.map(({ territoryId, armies }) => [territoryId, armies]));
    const territories = territoryBonuses.length ? state.territories.map((territory) => {
        const bonus = bonusByTerritoryId.get(territory.territoryId);
        return bonus === undefined ? territory : { ...territory, armies: territory.armies + bonus };
    }) : state.territories;
    const [base, ...continents] = allocation.sources;
    const revision = state.revision + 1;

    return {
        ...state,
        revision,
        players: state.players.map((entry) => entry === player ? { ...entry, exchangeCount: player.exchangeCount + 1 } : entry),
        territories,
        lastExchange: { memberId, revision, territoryBonuses },
        reinforcements: {
            total: allocation.total + armies,
            sources: [base, { kind: REINFORCEMENT_SOURCE.cardExchange, armies }, ...continents],
        },
        cards: {
            stock: [...cardIds, ...state.cards.stock],
            hands: { ...state.cards.hands, [memberId]: hand.filter((card) => !cardIds.includes(card)) },
        },
    };
}
