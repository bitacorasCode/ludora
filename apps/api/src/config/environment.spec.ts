import { validateEnvironment } from './environment.js';

describe('validateEnvironment', () => {
    const jwtSecret = 'd'.repeat(64);
    const validEnvironment = {
        NODE_ENV: 'production',
        PORT: '3001',
        DATABASE_URL: 'postgresql://ludora:password@localhost:5432/ludora?schema=public',
        JWT_SECRET: jwtSecret,
        MAIL_PROVIDER: 'resend',
        WEB_ORIGIN: 'https://ludora.example',
    };

    it('accepts a complete environment and keeps variables validated elsewhere', () => {
        expect(validateEnvironment(validEnvironment)).toEqual(validEnvironment);
    });

    it('accepts the postgres scheme and omitted optional variables', () => {
        const { NODE_ENV: _nodeEnv, PORT: _port, ...required } = validEnvironment;

        expect(() => validateEnvironment({ ...required, DATABASE_URL: 'postgres://localhost/ludora' })).not.toThrow();
    });

    it.each([
        ['a short JWT secret', { JWT_SECRET: 'too-short' }, 'JWT_SECRET must contain 64 hexadecimal characters.'],
        ['a missing JWT secret', { JWT_SECRET: undefined }, 'JWT_SECRET is required.'],
        ['a non-PostgreSQL database', { DATABASE_URL: 'mysql://localhost/ludora' }, 'DATABASE_URL must be a PostgreSQL'],
        ['an unknown NODE_ENV', { NODE_ENV: 'prod' }, 'NODE_ENV'],
        ['a non-numeric port', { PORT: 'http' }, 'PORT must be a number.'],
        ['a missing web origin in production', { WEB_ORIGIN: undefined }, 'WEB_ORIGIN is required in production.'],
        ['a web origin that is not a URL', { WEB_ORIGIN: 'ludora.example' }, 'WEB_ORIGIN must be the web app origin'],
    ])('fails at startup with %s', (_case, override, message) => {
        expect(() => validateEnvironment({ ...validEnvironment, ...override })).toThrow(message);
    });

    it('allows a missing web origin outside production', () => {
        expect(() => validateEnvironment({ ...validEnvironment, NODE_ENV: 'development', WEB_ORIGIN: undefined })).not.toThrow();
    });

    it('does not echo secret values in the error', () => {
        const leakedSecret = 'not-hex-but-secret-value';

        expect(() => validateEnvironment({ ...validEnvironment, JWT_SECRET: leakedSecret }))
            .toThrow(expect.objectContaining({ message: expect.not.stringContaining(leakedSecret) }));
    });
});
