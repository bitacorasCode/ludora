// Production requires WEB_ORIGIN; elsewhere the web app runs on its default local port.
const DEVELOPMENT_WEB_ORIGIN = 'http://localhost:3000';

/** The only origin allowed to open the event stream from a browser. */
export function getWebOrigin(environment: NodeJS.ProcessEnv = process.env) {
    return new URL(environment.WEB_ORIGIN ?? DEVELOPMENT_WEB_ORIGIN).origin;
}
