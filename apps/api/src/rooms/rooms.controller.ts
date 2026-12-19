import {
    Body,
    Controller,
    Get,
    Header,
    HttpCode,
    HttpStatus,
    Param,
    ParseUUIDPipe,
    Post,
    Req,
    UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import type { AuthenticatedRequest } from '../auth/types/authenticated-request.js';
import { RateLimitGuard } from '../common/guards/index.js';
import { ROOM_RATE_LIMIT_CONFIG } from '../config/rate-limit.js';
import { RoomModerationService } from './room-moderation.service.js';
import {
    type GuestActiveRoomsDto,
    guestActiveRoomsSchema,
    type GuestRoomMemberDto,
    guestRoomMemberSchema,
    type JoinGuestRoomDto,
    joinGuestRoomSchema,
    type JoinRoomDto,
    joinRoomSchema,
    type RoomMemberDto,
    roomMemberSchema,
    type RoomMemberTargetDto,
    roomMemberTargetSchema,
    type RotateRoomInviteDto,
    rotateRoomInviteSchema,
    type SelectRoomGameDto,
    selectRoomGameSchema,
} from './room-requests.js';
import { RoomsService } from './rooms.service.js';

@Controller('rooms')
export class RoomsController {
    constructor(
        private readonly roomsService: RoomsService,
        private readonly roomModerationService: RoomModerationService,
    ) { }

    @Post()
    @UseGuards(JwtAuthGuard, RateLimitGuard)
    @Header('Cache-Control', 'no-store')
    createRoom(@Req() { auth: { userId } }: AuthenticatedRequest) {
        return this.roomsService.create(userId);
    }

    @Get('active/memberships')
    @UseGuards(JwtAuthGuard, RateLimitGuard)
    @Header('Cache-Control', 'no-store')
    listActiveRooms(@Req() { auth: { userId } }: AuthenticatedRequest) {
        return this.roomsService.listForUser(userId);
    }

    @Post('active/memberships/guest')
    @UseGuards(RateLimitGuard)
    @HttpCode(HttpStatus.OK)
    @Header('Cache-Control', 'no-store')
    listGuestActiveRooms(@Body({ schema: guestActiveRoomsSchema }) { roomIds, guestCredential }: GuestActiveRoomsDto) {
        return this.roomsService.listForGuest(roomIds, guestCredential);
    }

    @Post('join')
    @UseGuards(JwtAuthGuard, RateLimitGuard)
    @HttpCode(HttpStatus.OK)
    @Header('Cache-Control', 'no-store')
    joinRoom(
        @Body({ schema: joinRoomSchema }) { inviteCode, guestCredential }: JoinRoomDto,
        @Req() { auth: { userId } }: AuthenticatedRequest,
    ) {
        return this.roomsService.joinAsUser(inviteCode, userId, guestCredential);
    }

    @Post('join/guest')
    @UseGuards(RateLimitGuard)
    @HttpCode(HttpStatus.OK)
    @Header('Cache-Control', 'no-store')
    joinGuestRoom(@Body({ schema: joinGuestRoomSchema }) data: JoinGuestRoomDto) {
        return this.roomsService.joinAsGuest(data);
    }

    @Post(':roomId/leave')
    @UseGuards(JwtAuthGuard, RateLimitGuard)
    @HttpCode(HttpStatus.OK)
    @Header('Cache-Control', 'no-store')
    leaveRoom(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: roomMemberSchema }) { memberId }: RoomMemberDto,
        @Req() { auth: { userId } }: AuthenticatedRequest,
    ) {
        return this.roomsService.leaveAsUser(roomId, memberId, userId);
    }

    @Post(':roomId/leave/guest')
    @UseGuards(RateLimitGuard)
    @HttpCode(HttpStatus.OK)
    @Header('Cache-Control', 'no-store')
    leaveGuestRoom(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: guestRoomMemberSchema }) { memberId, guestCredential }: GuestRoomMemberDto,
    ) {
        return this.roomsService.leaveAsGuest(roomId, memberId, guestCredential);
    }

    @Post(':roomId/presence')
    @Throttle({ default: ROOM_RATE_LIMIT_CONFIG.polling })
    @UseGuards(JwtAuthGuard, RateLimitGuard)
    @HttpCode(HttpStatus.OK)
    @Header('Cache-Control', 'no-store')
    recordPresence(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: roomMemberSchema }) { memberId }: RoomMemberDto,
        @Req() { auth: { userId } }: AuthenticatedRequest,
    ) {
        return this.roomsService.recordUserPresence(roomId, memberId, userId);
    }

    @Post(':roomId/presence/guest')
    @Throttle({ default: ROOM_RATE_LIMIT_CONFIG.polling })
    @UseGuards(RateLimitGuard)
    @HttpCode(HttpStatus.OK)
    @Header('Cache-Control', 'no-store')
    recordGuestPresence(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: guestRoomMemberSchema }) { memberId, guestCredential }: GuestRoomMemberDto,
    ) {
        return this.roomsService.recordGuestPresence(roomId, memberId, guestCredential);
    }

    @Post(':roomId/host')
    @UseGuards(JwtAuthGuard, RateLimitGuard)
    @HttpCode(HttpStatus.OK)
    @Header('Cache-Control', 'no-store')
    transferHost(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: roomMemberTargetSchema }) data: RoomMemberTargetDto,
        @Req() { auth: { userId } }: AuthenticatedRequest,
    ) {
        return this.roomModerationService.transferHost(roomId, userId, data);
    }

    @Post(':roomId/kick')
    @UseGuards(JwtAuthGuard, RateLimitGuard)
    @HttpCode(HttpStatus.OK)
    @Header('Cache-Control', 'no-store')
    kick(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: roomMemberTargetSchema }) data: RoomMemberTargetDto,
        @Req() { auth: { userId } }: AuthenticatedRequest,
    ) {
        return this.roomModerationService.kick(roomId, userId, data);
    }

    @Post(':roomId/invite/rotate')
    @UseGuards(JwtAuthGuard, RateLimitGuard)
    @HttpCode(HttpStatus.OK)
    @Header('Cache-Control', 'no-store')
    rotateInvite(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: rotateRoomInviteSchema }) data: RotateRoomInviteDto,
        @Req() { auth: { userId } }: AuthenticatedRequest,
    ) {
        return this.roomModerationService.rotateInvite(roomId, userId, data);
    }

    @Post(':roomId/game')
    @UseGuards(JwtAuthGuard, RateLimitGuard)
    @HttpCode(HttpStatus.OK)
    @Header('Cache-Control', 'no-store')
    selectGame(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: selectRoomGameSchema }) data: SelectRoomGameDto,
        @Req() { auth: { userId } }: AuthenticatedRequest,
    ) {
        return this.roomModerationService.selectGame(roomId, userId, data);
    }
}
