import {
    DEFEND_THE_ATTACK_ERROR_CODES,
    DEFEND_THE_ATTACK_MATCH_PHASE,
    DEFEND_THE_ATTACK_TURN_STEP,
    getCardExchangeArmies,
    getCardExchangeTerritoryBonuses,
    isValidTerritoryCardSet,
    REINFORCEMENT_SOURCE,
    type TerritoryDeckCardId,
} from '@ludora/contracts/games/defend-the-attack';
import { BadRequestException, ConflictException } from '@nestjs/common';

import type { DefendTheAttackMatchState } from './match-state.js';
import { requireCurrentTurn } from './turns.js';

export function exchangeCards(
    state: DefendTheAttackMatchState, memberId: string, expectedRevision: number, cardIds: readonly TerritoryDeckCardId[],
): DefendTheAttackMatchState {
    const turn = requireCurrentTurn(state, memberId, expectedRevision);
    const allocation = state.reinforcements;

    if (state.phase !== DEFEND_THE_ATTACK_MATCH_PHASE.turns || turn.step !== DEFEND_THE_ATTACK_TURN_STEP.reinforcements || !allocation) {
        throw new ConflictException('Cards can only be exchanged at the start of your turn.', {
            errorCode: DEFEND_THE_ATTACK_ERROR_CODES.reinforcementStepRequired,
        });
    }

    const alreadyExchanged = allocation.sources.some(({ kind }) => kind === REINFORCEMENT_SOURCE.cardExchange);
    if (alreadyExchanged) {
        throw new ConflictException('You already exchanged cards this turn.', { errorCode: DEFEND_THE_ATTACK_ERROR_CODES.cardExchangeUsed });
    }

    const player = state.players.find((entry) => entry.memberId === memberId);
    const hand = state.cards.hands[memberId] ?? [];
    const ownsAllCards = cardIds.every((card) => hand.includes(card));
    if (!player || !ownsAllCards || !isValidTerritoryCardSet(cardIds)) {
        throw new BadRequestException('Choose three cards from your hand with matching or different symbols.', {
            errorCode: DEFEND_THE_ATTACK_ERROR_CODES.cardExchangeInvalid,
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
