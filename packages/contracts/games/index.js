export const GAME_DEFINITIONS = Object.freeze([
    Object.freeze({ id: 'territorial-conquest', minPlayers: 3, maxPlayers: 6 }),
]);

export function findGameDefinition(gameId) {
    return GAME_DEFINITIONS.find(({ id }) => id === gameId);
}

export function isGameCompatible({ minPlayers, maxPlayers }, connectedPlayers) {
    return connectedPlayers >= minPlayers && connectedPlayers <= maxPlayers;
}
