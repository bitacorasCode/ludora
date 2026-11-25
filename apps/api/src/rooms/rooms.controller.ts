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

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import type { AuthenticatedRequest } from '../auth/types/authenticated-request.js';
import { InternalRequestGuard, RateLimitGuard } from '../common/guards/index.js';
import {
    type GuestRoomAccessDto,
    guestRoomAccessSchema,
    type JoinGuestRoomDto,
    joinGuestRoomSchema,
    type JoinRoomDto,
    joinRoomSchema,
} from './room-requests.js';
import { RoomsService } from './rooms.service.js';

@Controller('rooms')
@UseGuards(RateLimitGuard)
export class RoomsController {
    constructor(private readonly roomsService: RoomsService) { }

    @Post()
    @UseGuards(JwtAuthGuard)
    @Header('Cache-Control', 'no-store')
    createRoom(@Req() { auth: { userId } }: AuthenticatedRequest) {
        return this.roomsService.create(userId);
    }

    @Get(':roomId')
    @UseGuards(JwtAuthGuard)
    @Header('Cache-Control', 'no-store')
    getRoom(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Req() { auth: { userId } }: AuthenticatedRequest,
    ) {
        return this.roomsService.getForUser(roomId, userId);
    }

    @Post('join')
    @UseGuards(JwtAuthGuard)
    @HttpCode(HttpStatus.OK)
    @Header('Cache-Control', 'no-store')
    joinRoom(
        @Body({ schema: joinRoomSchema }) { inviteCode }: JoinRoomDto,
        @Req() { auth: { userId } }: AuthenticatedRequest,
    ) {
        return this.roomsService.joinAsUser(inviteCode, userId);
    }

    @Post('join/guest')
    @UseGuards(InternalRequestGuard)
    @HttpCode(HttpStatus.OK)
    @Header('Cache-Control', 'no-store')
    joinGuestRoom(@Body({ schema: joinGuestRoomSchema }) data: JoinGuestRoomDto) {
        return this.roomsService.joinAsGuest(data);
    }

    @Post(':roomId/guest-access')
    @UseGuards(InternalRequestGuard)
    @HttpCode(HttpStatus.OK)
    @Header('Cache-Control', 'no-store')
    getGuestRoom(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: guestRoomAccessSchema }) { guestCredential }: GuestRoomAccessDto,
    ) {
        return this.roomsService.getForGuest(roomId, guestCredential);
    }
}
