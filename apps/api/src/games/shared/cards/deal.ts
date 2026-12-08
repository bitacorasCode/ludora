export function dealRoundRobin<TCard>(deck: readonly TCard[], memberIds: readonly string[], cardsPerHand: number) {
    const hands: Record<string, TCard[]> = Object.fromEntries(memberIds.map((memberId) => [memberId, []]));
    const dealtCount = cardsPerHand * memberIds.length;

    deck.slice(0, dealtCount).forEach((card, index) => {
        hands[memberIds[index % memberIds.length]].push(card);
    });

    return { hands, rest: deck.slice(dealtCount) };
}
