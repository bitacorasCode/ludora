import type {
    ThousandCard,
    ThousandFirstPlayerDrawState,
    ThousandLastDraw,
    ThousandMatchPhase,
    ThousandMeld,
    ThousandPlayer,
    ThousandTurn,
} from '@ludora/contracts/games/thousand';

/**
 * Complete match state stored on the server. It includes hidden cards, so send
 * players the result of toThousandMatchView instead of this object.
 */
export type ThousandMatchState = {
    /** Seating order. Turns pass to the next seat. */
    players: ThousandPlayer[];
    revision: number;
    phase: ThousandMatchPhase;
    firstPlayerDraw: ThousandFirstPlayerDrawState & { deck: ThousandCard[] };
    firstPlayerId: string | null;
    dealerId: string | null;
    stock: ThousandCard[];
    discardPile: ThousandCard[];
    hands: Record<string, ThousandCard[]>;
    turn: ThousandTurn | null;
    /** `cardIds` stays on the server except for the player who drew them. */
    lastDraw: (ThousandLastDraw & { cardIds: string[] }) | null;
    /** Counts every turn of every player, starting at 1 after the deal. */
    turnNumber: number;
    melds: ThousandMeld[];
    /** Turn number when each player first laid down. */
    laidDownTurns: Record<string, number>;
    winnerId: string | null;
};

export function getNextSeat(players: readonly ThousandPlayer[], memberId: string, offset = 1) {
    const seat = players.findIndex((player) => player.memberId === memberId);

    return players[(seat + offset + players.length) % players.length];
}
