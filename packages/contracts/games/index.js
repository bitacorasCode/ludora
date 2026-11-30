export const DEFEND_THE_ATTACK_GAME_ID = 'territorial-conquest';
export const MIL_GAME_ID = 'mil';

export const GAME_DEFINITIONS = Object.freeze([
    Object.freeze({ id: DEFEND_THE_ATTACK_GAME_ID, minPlayers: 3, maxPlayers: 6 }),
    Object.freeze({ id: MIL_GAME_ID, minPlayers: 2, maxPlayers: 5 }),
]);

export function findGameDefinition(gameId) {
    return GAME_DEFINITIONS.find(({ id }) => id === gameId);
}

export function isGameCompatible({ minPlayers, maxPlayers }, connectedPlayers) {
    return connectedPlayers >= minPlayers && connectedPlayers <= maxPlayers;
}
