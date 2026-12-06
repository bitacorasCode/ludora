import type {
    DefendTheAttackMatchView,
    DefendTheAttackMission,
    DefendTheAttackSharedState,
    TerritoryDeckCardId,
} from '@ludora/contracts/games/defend-the-attack';

export type MatchCards = {
    stock: TerritoryDeckCardId[];
    hands: Record<string, TerritoryDeckCardId[]>;
};

/**
 * Complete match state stored on the server. It includes every hand and mission,
 * so send players the result of toDefendTheAttackMatchView instead of this object.
 */
export type DefendTheAttackMatchState = DefendTheAttackSharedState & {
    cards: MatchCards;
    missions: Record<string, DefendTheAttackMission>;
};

export function toDefendTheAttackMatchView(
    { cards, missions, ...shared }: DefendTheAttackMatchState, memberId: string,
): DefendTheAttackMatchView {
    return {
        ...shared,
        cards: { stockCount: cards.stock.length, hand: cards.hands[memberId] ?? [] },
        mission: missions[memberId] ?? null,
    };
}
