import { randomInt } from 'node:crypto';

import { DIE_SIDES, MIN_DIE_VALUE } from '@ludora/contracts/games/defend-the-attack';

export function rollDie() {
    return randomInt(MIN_DIE_VALUE, DIE_SIDES + 1);
}
