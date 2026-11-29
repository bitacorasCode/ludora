/** Stack trace for background jobs whose errors carry no user data. */
export function getErrorTrace(error: unknown): string {
    return error instanceof Error ? (error.stack ?? error.message) : String(error);
}

/**
 * Error class and code without the message. Use it where messages can echo
 * query arguments or recipient data, such as Prisma or mail delivery errors.
 */
export function getErrorType(error: unknown): string {
    if (!(error instanceof Error)) return typeof error;

    const code = 'code' in error && typeof error.code === 'string' ? ` (${error.code})` : '';

    return `${error.name}${code}`;
}
