import { Injectable, Logger, type OnApplicationBootstrap, type OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Client } from 'pg';
import { type Observable, Subject } from 'rxjs';

import { MILLISECONDS_PER_SECOND } from '../common/constants/time.js';
import { getErrorType } from '../common/observability/error-details.js';
import { ROOM_EVENTS_CHANNEL, type RoomEvent, roomEventSchema } from './room-events.js';

const RECONNECT_MIN_DELAY_MS = MILLISECONDS_PER_SECOND;
const RECONNECT_MAX_DELAY_MS = 30 * MILLISECONDS_PER_SECOND;

/**
 * LISTEN needs its own long-lived connection: Prisma's pooled connections are
 * borrowed per query and would drop the subscription.
 */
@Injectable()
export class RoomEventsListener implements OnApplicationBootstrap, OnModuleDestroy {
    private readonly logger = new Logger(RoomEventsListener.name);
    private readonly events = new Subject<RoomEvent>();
    private client?: Client;
    private reconnectTimer?: ReturnType<typeof setTimeout>;
    private reconnectDelayMs = RECONNECT_MIN_DELAY_MS;
    private isStopping = false;

    readonly events$: Observable<RoomEvent> = this.events.asObservable();

    constructor(private readonly config: ConfigService) {}

    async onApplicationBootstrap() {
        await this.connect();
    }

    async onModuleDestroy() {
        this.isStopping = true;
        clearTimeout(this.reconnectTimer);
        this.events.complete();
        await this.client?.end().catch(() => undefined);
    }

    private async connect() {
        const client = new Client({ connectionString: this.config.getOrThrow<string>('DATABASE_URL') });
        client.on('notification', ({ payload }) => this.publish(payload));
        client.on('error', (error) => this.handleDisconnect(client, error));
        client.on('end', () => this.handleDisconnect(client));

        try {
            await client.connect();
            await client.query(`LISTEN ${ROOM_EVENTS_CHANNEL}`);
            this.client = client;
            this.reconnectDelayMs = RECONNECT_MIN_DELAY_MS;
        } catch (error) {
            this.handleDisconnect(client, error);
        }
    }

    private publish(payload: string | undefined) {
        try {
            const event = roomEventSchema.safeParse(JSON.parse(payload ?? ''));
            if (event.success) this.events.next(event.data);
        } catch {
            this.logger.warn('Ignored a malformed room event notification.');
        }
    }

    // Notifications sent while disconnected are lost; clients catch up from the match revision.
    private handleDisconnect(client: Client, error?: unknown) {
        if (this.isStopping || this.reconnectTimer || (this.client && this.client !== client)) return;

        this.logger.warn(`Room events listener disconnected${error ? ` (${getErrorType(error)})` : ''}; reconnecting.`);
        this.client = undefined;
        client.removeAllListeners();
        void client.end().catch(() => undefined);

        this.reconnectTimer = setTimeout(() => {
            this.reconnectTimer = undefined;
            void this.connect();
        }, this.reconnectDelayMs);
        this.reconnectDelayMs = Math.min(this.reconnectDelayMs * 2, RECONNECT_MAX_DELAY_MS);
    }
}
