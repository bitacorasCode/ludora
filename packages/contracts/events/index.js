export const EVENT_STREAM_PATH = '/events';

// The stream sends a ping at least this often, so clients can tell a silent stream from a dead one.
export const EVENT_PING_INTERVAL_MS = 25_000;

export const EVENT_TYPE = Object.freeze({
    matchUpdated: 'match.updated',
    roomUpdated: 'room.updated',
    ping: 'ping',
});
