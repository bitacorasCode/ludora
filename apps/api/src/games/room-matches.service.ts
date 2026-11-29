import { DEFEND_THE_ATTACK_GAME_ID, findGameDefinition, type GameId } from '@ludora/contracts/games';
import { Injectable } from '@nestjs/common';

import { type InitializeRoomMatch, RoomModerationService } from '../rooms/room-moderation.service.js';
import { RoomsService } from '../rooms/rooms.service.js';
import { DefendTheAttackService } from './defend-the-attack/defend-the-attack.service.js';

type RoomDetails = Awaited<ReturnType<RoomsService['getForUser']>>;

@Injectable()
export class RoomMatchesService {
    private readonly games;

    constructor(
        private readonly rooms: RoomsService,
        private readonly moderation: RoomModerationService,
        defendTheAttack: DefendTheAttackService,
    ) {
        this.games = {
            [DEFEND_THE_ATTACK_GAME_ID]: defendTheAttack,
        } satisfies Record<GameId, { createMatch: InitializeRoomMatch }>;
    }

    startMatch(roomId: string, userId: string, memberId: string) {
        return this.moderation.startMatch(roomId, userId, memberId,
            (setup, tx) => this.games[setup.gameId].createMatch(setup, tx));
    }

    async getForUser(roomId: string, userId: string) {
        return this.withMatch(roomId, await this.rooms.getForUser(roomId, userId));
    }

    async getForGuest(roomId: string, guestCredential: string) {
        return this.withMatch(roomId, await this.rooms.getForGuest(roomId, guestCredential));
    }

    private async withMatch(roomId: string, room: RoomDetails) {
        const game = room.selectedGameId ? findGameDefinition(room.selectedGameId) : undefined;
        const match = game && room.activeMatchId
            ? await this.games[game.id].getForViewer(roomId, room.activeMatchId, room.viewer.memberId)
            : null;

        return {
            ...room,
            matchOpening: match?.opening ?? null,
            viewerMission: match?.mission ?? null,
        };
    }
}
