import { Body, Controller, Header, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post, Req, UseGuards } from '@nestjs/common';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import type { AuthenticatedRequest } from '../auth/types/authenticated-request.js';
import { RateLimitGuard } from '../common/guards/index.js';
import { getGuestIdentity } from '../rooms/room-member-identity.js';
import { type GuestRoomMemberDto, guestRoomMemberSchema, type RoomMemberDto, roomMemberSchema } from '../rooms/room-requests.js';
import { RoomsService } from '../rooms/rooms.service.js';
import { EventTicketService } from './event-ticket.service.js';

@Controller('rooms/:roomId/events')
export class EventsController {
    constructor(
        private readonly rooms: RoomsService,
        private readonly tickets: EventTicketService,
    ) {}

    @Post('ticket')
    @UseGuards(JwtAuthGuard, RateLimitGuard)
    @HttpCode(HttpStatus.OK)
    @Header('Cache-Control', 'no-store')
    async issueTicket(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: roomMemberSchema }) { memberId }: RoomMemberDto,
        @Req() { auth: { userId } }: AuthenticatedRequest,
    ) {
        await this.rooms.assertMember(roomId, memberId, { userId });
        return this.tickets.issue({ roomId, memberId, isGuest: false });
    }

    @Post('ticket/guest')
    @UseGuards(RateLimitGuard)
    @HttpCode(HttpStatus.OK)
    @Header('Cache-Control', 'no-store')
    async issueGuestTicket(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: guestRoomMemberSchema }) { memberId, guestCredential }: GuestRoomMemberDto,
    ) {
        await this.rooms.assertMember(roomId, memberId, getGuestIdentity(roomId, guestCredential));
        return this.tickets.issue({ roomId, memberId, isGuest: true });
    }
}
