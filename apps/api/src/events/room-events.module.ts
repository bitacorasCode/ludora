import { Module } from '@nestjs/common';

import { RoomEventsListener } from './room-events.listener.js';
import { RoomEventsPublisher } from './room-events.publisher.js';

@Module({
    providers: [RoomEventsPublisher, RoomEventsListener],
    exports: [RoomEventsPublisher, RoomEventsListener],
})
export class RoomEventsModule {}
