export type GameId = 'territorial-conquest';

export type GameDefinition = Readonly<{
    id: GameId;
    minPlayers: number;
    maxPlayers: number;
}>;

export const GAME_DEFINITIONS: readonly GameDefinition[];
export declare function findGameDefinition(gameId: string): GameDefinition | undefined;
export declare function isGameCompatible(game: GameDefinition, connectedPlayers: number): boolean;
