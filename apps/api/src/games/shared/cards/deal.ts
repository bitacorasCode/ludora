/**
 * Deals one card at a time around the table, in `memberIds` order, until each
 * member holds `cardsPerHand`. Returns the hands and the cards left over, in order.
 */
export function dealRoundRobin<TCard>(deck: readonly TCard[], memberIds: readonly string[], cardsPerHand: number) {
    const hands: Record<string, TCard[]> = Object.fromEntries(memberIds.map((memberId) => [memberId, []]));
    const dealtCount = cardsPerHand * memberIds.length;

    deck.slice(0, dealtCount).forEach((card, index) => {
        hands[memberIds[index % memberIds.length]].push(card);
    });

    return { hands, rest: deck.slice(dealtCount) };
}
