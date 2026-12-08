import { Injectable, Logger, type OnApplicationBootstrap, type OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Client } from 'pg';
import { type Observable, Subject } from 'rxjs';

import { MILLISECONDS_PER_SECOND } from '../../common/constants/time.js';
import { getErrorType } from '../../common/observability/error-details.js';
import { MATCH_UPDATES_CHANNEL, type MatchUpdate, matchUpdateSchema } from './match-events.js';

const RECONNECT_MIN_DELAY_MS = MILLISECONDS_PER_SECOND;
const RECONNECT_MAX_DELAY_MS = 30 * MILLISECONDS_PER_SECOND;

/**
 * LISTEN needs its own long-lived connection: Prisma's pooled connections are
 * borrowed per query and would drop the subscription.
 */
@Injectable()
export class MatchEventsListener implements OnApplicationBootstrap, OnModuleDestroy {
    private readonly logger = new Logger(MatchEventsListener.name);
    private readonly updates = new Subject<MatchUpdate>();
    private client?: Client;
    private reconnectTimer?: ReturnType<typeof setTimeout>;
    private reconnectDelayMs = RECONNECT_MIN_DELAY_MS;
    private isStopping = false;

    readonly updates$: Observable<MatchUpdate> = this.updates.asObservable();

    constructor(private readonly config: ConfigService) {}

    async onApplicationBootstrap() {
        await this.connect();
    }

    async onModuleDestroy() {
        this.isStopping = true;
        clearTimeout(this.reconnectTimer);
        this.updates.complete();
        await this.client?.end().catch(() => undefined);
    }

    private async connect() {
        const client = new Client({ connectionString: this.config.getOrThrow<string>('DATABASE_URL') });
        client.on('notification', ({ payload }) => this.publish(payload));
        client.on('error', (error) => this.handleDisconnect(client, error));
        client.on('end', () => this.handleDisconnect(client));

        try {
            await client.connect();
            await client.query(`LISTEN ${MATCH_UPDATES_CHANNEL}`);
            this.client = client;
            this.reconnectDelayMs = RECONNECT_MIN_DELAY_MS;
        } catch (error) {
            this.handleDisconnect(client, error);
        }
    }

    private publish(payload: string | undefined) {
        try {
            const update = matchUpdateSchema.safeParse(JSON.parse(payload ?? ''));
            if (update.success) this.updates.next(update.data);
        } catch {
            this.logger.warn('Ignored a malformed match update notification.');
        }
    }

    // Notifications sent while disconnected are lost; clients catch up from the match revision.
    private handleDisconnect(client: Client, error?: unknown) {
        if (this.isStopping || this.reconnectTimer || (this.client && this.client !== client)) return;

        this.logger.warn(`Match updates listener disconnected${error ? ` (${getErrorType(error)})` : ''}; reconnecting.`);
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
