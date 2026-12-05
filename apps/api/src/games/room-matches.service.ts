import { DEFEND_THE_ATTACK_GAME_ID, findGameDefinition, type GameId, THOUSAND_GAME_ID } from '@ludora/contracts/games';
import type { DefendTheAttackMatchView, MatchMission } from '@ludora/contracts/games/defend-the-attack';
import type { ThousandMatchView } from '@ludora/contracts/games/thousand';
import { Injectable } from '@nestjs/common';

import { type InitializeRoomMatch, RoomModerationService } from '../rooms/room-moderation.service.js';
import { RoomsService } from '../rooms/rooms.service.js';
import { DefendTheAttackService } from './defend-the-attack/defend-the-attack.service.js';
import { ThousandService } from './thousand/thousand.service.js';

type RoomDetails = Awaited<ReturnType<RoomsService['getForUser']>>;

/** The active match as one member may see it. `gameId` tells clients how to read `state`. */
type RoomMatchView =
    | { gameId: typeof DEFEND_THE_ATTACK_GAME_ID; state: DefendTheAttackMatchView; viewerMission: MatchMission | null }
    | { gameId: typeof THOUSAND_GAME_ID; state: ThousandMatchView };

type RoomGame = {
    createMatch: InitializeRoomMatch;
    getViewerMatch: (roomId: string, matchId: string, memberId: string) => Promise<RoomMatchView | null>;
};

@Injectable()
export class RoomMatchesService {
    private readonly games: Record<GameId, RoomGame>;

    constructor(
        private readonly rooms: RoomsService,
        private readonly moderation: RoomModerationService,
        defendTheAttack: DefendTheAttackService,
        thousand: ThousandService,
    ) {
        this.games = {
            [DEFEND_THE_ATTACK_GAME_ID]: {
                createMatch: (setup, tx) => defendTheAttack.createMatch(setup, tx),
                getViewerMatch: async (roomId, matchId, memberId) => {
                    const match = await defendTheAttack.getForViewer(roomId, matchId, memberId);

                    return match && {
                        gameId: DEFEND_THE_ATTACK_GAME_ID,
                        state: match.state,
                        viewerMission: match.mission,
                    };
                },
            },
            [THOUSAND_GAME_ID]: {
                createMatch: (setup, tx) => thousand.createMatch(setup, tx),
                getViewerMatch: async (roomId, matchId, memberId) => {
                    const state = await thousand.getForViewer(roomId, matchId, memberId);

                    return state && { gameId: THOUSAND_GAME_ID, state };
                },
            },
        };
    }

    startMatch(roomId: string, userId: string, memberId: string) {
        return this.moderation.startMatch(roomId, userId, memberId,
            (setup, tx) => this.games[setup.gameId].createMatch(setup, tx));
    }

    async getForUser(roomId: string, userId: string, matchId?: string) {
        const room = await this.rooms.getForUser(roomId, userId, { matchId, finishedMatchGameId: DEFEND_THE_ATTACK_GAME_ID });
        return this.withMatch(roomId, room);
    }

    async getForGuest(roomId: string, guestCredential: string, matchId?: string) {
        const room = await this.rooms.getForGuest(roomId, guestCredential, { matchId, finishedMatchGameId: DEFEND_THE_ATTACK_GAME_ID });
        return this.withMatch(roomId, room);
    }

    private async withMatch(roomId: string, room: RoomDetails) {
        const game = room.selectedGameId ? findGameDefinition(room.selectedGameId) : undefined;
        const match = game && room.activeMatchId
            ? await this.games[game.id].getViewerMatch(roomId, room.activeMatchId, room.viewer.memberId)
            : null;

        return { ...room, match };
    }
}
