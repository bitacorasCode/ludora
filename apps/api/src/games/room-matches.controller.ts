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
    Query,
    Req,
    UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import type { AuthenticatedRequest } from '../auth/types/authenticated-request.js';
import { RateLimitGuard } from '../common/guards/index.js';
import { ROOM_RATE_LIMIT_CONFIG } from '../config/rate-limit.js';
import {
    type GuestRoomAccessDto,
    guestRoomAccessSchema,
    type RoomMemberDto,
    roomMemberSchema,
} from '../rooms/room-requests.js';
import { RoomMatchesService } from './room-matches.service.js';

@Controller('rooms')
export class RoomMatchesController {
    constructor(private readonly roomMatches: RoomMatchesService) {}

    @Get(':roomId')
    @Throttle({ default: ROOM_RATE_LIMIT_CONFIG.polling })
    @UseGuards(JwtAuthGuard, RateLimitGuard)
    @Header('Cache-Control', 'no-store')
    getRoom(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Req() { auth: { userId } }: AuthenticatedRequest,
        @Query('matchId', new ParseUUIDPipe({ optional: true })) matchId?: string,
    ) {
        return this.roomMatches.getForUser(roomId, userId, matchId?.toLowerCase());
    }

    @Post(':roomId/guest-access')
    @Throttle({ default: ROOM_RATE_LIMIT_CONFIG.polling })
    @UseGuards(RateLimitGuard)
    @HttpCode(HttpStatus.OK)
    @Header('Cache-Control', 'no-store')
    getGuestRoom(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: guestRoomAccessSchema }) { guestCredential }: GuestRoomAccessDto,
        @Query('matchId', new ParseUUIDPipe({ optional: true })) matchId?: string,
    ) {
        return this.roomMatches.getForGuest(roomId, guestCredential, matchId?.toLowerCase());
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
        return this.roomMatches.startMatch(roomId, userId, memberId);
    }
}
