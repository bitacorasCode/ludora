import { randomInt } from 'node:crypto';

export function shuffle<T>(values: readonly T[]): T[] {
    const shuffled = [...values];

    for (let index = shuffled.length - 1; index > 0; index -= 1) {
        const other = randomInt(index + 1);
        [shuffled[index], shuffled[other]] = [shuffled[other], shuffled[index]];
    }

    return shuffled;
}
