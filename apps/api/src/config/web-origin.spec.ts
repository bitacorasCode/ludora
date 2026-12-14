import { validateEnvironment } from './environment.js';
import { getWebOrigin } from './web-origin.js';

describe('getWebOrigin', () => {
    it.each([
        ['https://Ludora.example/es?view=rooms#lobby', 'https://ludora.example'],
        ['http://localhost:3100/', 'http://localhost:3100'],
    ])('uses the origin of %s as the CORS value', (configured, origin) => {
        expect(getWebOrigin({ WEB_ORIGIN: configured })).toBe(origin);
    });

    it('uses the local web app when development omits the web origin', () => {
        const environment = validateEnvironment({
            NODE_ENV: 'development',
            DATABASE_URL: 'postgresql://localhost/tests',
            JWT_SECRET: '0'.repeat(64),
        });

        expect(getWebOrigin({ WEB_ORIGIN: environment.WEB_ORIGIN })).toBe('http://localhost:3000');
    });
});
