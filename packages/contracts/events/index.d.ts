export const EVENT_STREAM_PATH: '/events';
export const EVENT_PING_INTERVAL_MS: number;

export const EVENT_TYPE: Readonly<{ matchUpdated: 'match.updated'; roomUpdated: 'room.updated'; ping: 'ping' }>;

/** Only says that a match changed; each player then reads their own view of it. A `room.updated` event carries no data. */
export type MatchUpdatedEvent = { matchId: string; revision: number };
