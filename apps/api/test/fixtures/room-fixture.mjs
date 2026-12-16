// Local browser-test support. Never imported by the application.
/* eslint no-unused-vars: error, unused-imports/no-unused-vars: off -- Use JavaScript scope checks in this standalone Node fixture. */
import { readFileSync } from 'node:fs';

import pg from 'pg';

import { getLocalDatabaseUrl, TEMPORARY_EMAIL, UUID } from './local-database.mjs';

// Ages just past the cutoffs in src/rooms/room-presence.config.ts.
const GUEST_AGES = {
  'disconnect-guest': '3 minutes',
  'abandon-guest': '6 minutes',
};
const IDLE_ROOM_AGE = '31 minutes';

const { roomId, hostEmail, guestNumber, state } = JSON.parse(readFileSync(0, 'utf8'));
const operation = process.argv[2];

if (typeof roomId !== 'string' || !UUID.test(roomId)) throw new Error('The E2E room ID must be a UUID.');
if (typeof hostEmail !== 'string' || !TEMPORARY_EMAIL.test(hostEmail)) {
  throw new Error('Only rooms hosted by temporary E2E accounts are allowed.');
}

const pool = new pg.Pool({ connectionString: getLocalDatabaseUrl().href });

try {
  let result;

  if (operation in GUEST_AGES) {
    if (!Number.isInteger(guestNumber) || guestNumber <= 0) throw new Error('A guest number is required.');
    result = await pool.query(
      `UPDATE room_members AS members SET last_seen_at = NOW() - $4::interval
       FROM rooms JOIN users ON users.id = rooms.host_id
       WHERE members.room_id = rooms.id AND rooms.id = $1::uuid AND users.email = $2 AND members.guest_number = $3`,
      [roomId, hostEmail, guestNumber, GUEST_AGES[operation]],
    );
  } else if (operation === 'expire-room') {
    result = await pool.query(
      `UPDATE rooms SET last_active_at = NOW() - $3::interval
       FROM users WHERE users.id = rooms.host_id AND rooms.id = $1::uuid AND users.email = $2`,
      [roomId, hostEmail, IDLE_ROOM_AGE],
    );
  } else if (operation === 'read-match') {
    result = await pool.query(
      `SELECT matches.state FROM room_matches AS matches
       JOIN rooms ON rooms.active_match_id = matches.id JOIN users ON users.id = rooms.host_id
       WHERE rooms.id = $1::uuid AND users.email = $2`,
      [roomId, hostEmail],
    );
    process.stdout.write(JSON.stringify(result.rows[0]?.state ?? null));
  } else if (operation === 'write-match') {
    if (typeof state !== 'object' || state === null) throw new Error('A match state object is required.');
    result = await pool.query(
      `UPDATE room_matches AS matches SET state = $3::jsonb
       FROM rooms JOIN users ON users.id = rooms.host_id
       WHERE rooms.active_match_id = matches.id AND rooms.id = $1::uuid AND users.email = $2`,
      [roomId, hostEmail, JSON.stringify(state)],
    );
  } else {
    throw new Error('Unsupported room fixture operation.');
  }

  if (result.rowCount !== 1) throw new Error('Exactly one temporary room row must match.');
} finally {
  await pool.end();
}
