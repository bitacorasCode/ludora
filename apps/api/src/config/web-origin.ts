/** The only origin allowed to open the event stream from a browser. */
export function getWebOrigin(environment: NodeJS.ProcessEnv = process.env) {
    return new URL(environment.WEB_ORIGIN!).origin;
}
