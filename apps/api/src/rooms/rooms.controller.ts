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
    type GuestInitialPlacementDto,
    guestInitialPlacementSchema,
    type GuestOpeningColorDto,
    guestOpeningColorSchema,
    type GuestOpeningRollDto,
    guestOpeningRollSchema,
    type GuestRoomAccessDto,
    guestRoomAccessSchema,
    type GuestRoomMemberDto,
    guestRoomMemberSchema,
    type InitialPlacementDto,
    initialPlacementSchema,
    type JoinGuestRoomDto,
    joinGuestRoomSchema,
    type JoinRoomDto,
    joinRoomSchema,
    type OpeningColorDto,
    openingColorSchema,
    type OpeningRollDto,
    openingRollSchema,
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

    @Get(':roomId')
    @Throttle({ default: ROOM_RATE_LIMIT_CONFIG.polling })
    @UseGuards(JwtAuthGuard, RateLimitGuard)
    @Header('Cache-Control', 'no-store')
    getRoom(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Req() { auth: { userId } }: AuthenticatedRequest,
    ) {
        return this.roomsService.getForUser(roomId, userId);
    }

    @Post('join')
    @UseGuards(JwtAuthGuard, RateLimitGuard)
    @HttpCode(HttpStatus.OK)
    @Header('Cache-Control', 'no-store')
    joinRoom(
        @Body({ schema: joinRoomSchema }) { inviteCode }: JoinRoomDto,
        @Req() { auth: { userId } }: AuthenticatedRequest,
    ) {
        return this.roomsService.joinAsUser(inviteCode, userId);
    }

    @Post('join/guest')
    @UseGuards(RateLimitGuard)
    @HttpCode(HttpStatus.OK)
    @Header('Cache-Control', 'no-store')
    joinGuestRoom(@Body({ schema: joinGuestRoomSchema }) data: JoinGuestRoomDto) {
        return this.roomsService.joinAsGuest(data);
    }

    @Post(':roomId/guest-access')
    @Throttle({ default: ROOM_RATE_LIMIT_CONFIG.polling })
    @UseGuards(RateLimitGuard)
    @HttpCode(HttpStatus.OK)
    @Header('Cache-Control', 'no-store')
    getGuestRoom(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: guestRoomAccessSchema }) { guestCredential }: GuestRoomAccessDto,
    ) {
        return this.roomsService.getForGuest(roomId, guestCredential);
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

    @Post(':roomId/match/start')
    @UseGuards(JwtAuthGuard, RateLimitGuard)
    @HttpCode(HttpStatus.OK)
    @Header('Cache-Control', 'no-store')
    startMatch(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: roomMemberSchema }) { memberId }: RoomMemberDto,
        @Req() { auth: { userId } }: AuthenticatedRequest,
    ) {
        return this.roomModerationService.startMatch(roomId, userId, memberId);
    }

    @Post(':roomId/match/color')
    @UseGuards(JwtAuthGuard, RateLimitGuard)
    @HttpCode(HttpStatus.OK)
    @Header('Cache-Control', 'no-store')
    chooseColor(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: openingColorSchema }) data: OpeningColorDto,
        @Req() { auth: { userId } }: AuthenticatedRequest,
    ) {
        return this.roomsService.chooseColorAsUser(roomId, userId, data);
    }

    @Post(':roomId/match/color/guest')
    @UseGuards(RateLimitGuard)
    @HttpCode(HttpStatus.OK)
    @Header('Cache-Control', 'no-store')
    chooseGuestColor(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: guestOpeningColorSchema }) data: GuestOpeningColorDto,
    ) {
        return this.roomsService.chooseColorAsGuest(roomId, data);
    }

    @Post(':roomId/match/roll')
    @UseGuards(JwtAuthGuard, RateLimitGuard)
    @HttpCode(HttpStatus.OK)
    @Header('Cache-Control', 'no-store')
    rollOpening(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: openingRollSchema }) data: OpeningRollDto,
        @Req() { auth: { userId } }: AuthenticatedRequest,
    ) {
        return this.roomsService.rollOpeningAsUser(roomId, userId, data);
    }

    @Post(':roomId/match/roll/guest')
    @UseGuards(RateLimitGuard)
    @HttpCode(HttpStatus.OK)
    @Header('Cache-Control', 'no-store')
    rollGuestOpening(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: guestOpeningRollSchema }) data: GuestOpeningRollDto,
    ) {
        return this.roomsService.rollOpeningAsGuest(roomId, data);
    }

    @Post(':roomId/match/placement')
    @UseGuards(JwtAuthGuard, RateLimitGuard)
    @HttpCode(HttpStatus.OK)
    @Header('Cache-Control', 'no-store')
    placeInitialReinforcements(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: initialPlacementSchema }) data: InitialPlacementDto,
        @Req() { auth: { userId } }: AuthenticatedRequest,
    ) {
        return this.roomsService.placeInitialReinforcementsAsUser(roomId, userId, data);
    }

    @Post(':roomId/match/placement/guest')
    @UseGuards(RateLimitGuard)
    @HttpCode(HttpStatus.OK)
    @Header('Cache-Control', 'no-store')
    placeGuestInitialReinforcements(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: guestInitialPlacementSchema }) data: GuestInitialPlacementDto,
    ) {
        return this.roomsService.placeInitialReinforcementsAsGuest(roomId, data);
    }
}
