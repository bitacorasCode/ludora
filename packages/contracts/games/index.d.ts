export const DEFEND_THE_ATTACK_GAME_ID: 'territorial-conquest';
export const MIL_GAME_ID: 'mil';
export type GameId = typeof DEFEND_THE_ATTACK_GAME_ID | typeof MIL_GAME_ID;

export type GameDefinition = Readonly<{
    id: GameId;
    minPlayers: number;
    maxPlayers: number;
}>;

export const GAME_DEFINITIONS: readonly GameDefinition[];
export declare function findGameDefinition(gameId: string): GameDefinition | undefined;
export declare function isGameCompatible(game: GameDefinition, connectedPlayers: number): boolean;
