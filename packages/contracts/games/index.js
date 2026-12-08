export const DEFEND_THE_ATTACK_GAME_ID = 'defend-the-attack';
export const THOUSAND_GAME_ID = 'thousand';

export const GAME_DEFINITIONS = Object.freeze([
    Object.freeze({ id: DEFEND_THE_ATTACK_GAME_ID, minPlayers: 3, maxPlayers: 6 }),
    Object.freeze({ id: THOUSAND_GAME_ID, minPlayers: 2, maxPlayers: 5 }),
]);

export function findGameDefinition(gameId) {
    return GAME_DEFINITIONS.find(({ id }) => id === gameId);
}

export function isGameCompatible({ minPlayers, maxPlayers }, connectedPlayers) {
    return connectedPlayers >= minPlayers && connectedPlayers <= maxPlayers;
}

const GUEST_MOVE_PATH_SUFFIX = 'guest';

export function getGuestMovePath(path) {
    return `${path}/${GUEST_MOVE_PATH_SUFFIX}`;
}
