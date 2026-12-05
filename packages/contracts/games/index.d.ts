export const DEFEND_THE_ATTACK_GAME_ID: 'territorial-conquest';
export const THOUSAND_GAME_ID: 'thousand';
export type GameId = typeof DEFEND_THE_ATTACK_GAME_ID | typeof THOUSAND_GAME_ID;

export type GameDefinition = Readonly<{
    id: GameId;
    minPlayers: number;
    maxPlayers: number;
}>;

export const GAME_DEFINITIONS: readonly GameDefinition[];
export declare function findGameDefinition(gameId: string): GameDefinition | undefined;
export declare function isGameCompatible(game: GameDefinition, connectedPlayers: number): boolean;

/** The guest variant of a move path, such as `draw/guest`. */
export declare function getGuestMovePath<TPath extends string>(path: TPath): `${TPath}/guest`;
