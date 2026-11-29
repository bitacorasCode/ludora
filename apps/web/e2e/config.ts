export const E2E_WEB_PORT = 3100;
export const E2E_API_PORT = 3101;
export const E2E_PROXY_PORT = 3102;
export const E2E_CLIENT_IP_HEADER = 'cf-connecting-ip';

// Test-only secret shared by the API and Next servers that Playwright starts on the
// ports above. It overrides local .env values for those processes only.
export const E2E_INTERNAL_API_SECRET = 'e2e0'.repeat(16);

export const E2E_WEB_URL = `http://localhost:${E2E_WEB_PORT}`;
export const E2E_API_URL = `http://localhost:${E2E_API_PORT}`;
export const E2E_PROXY_URL = `http://127.0.0.1:${E2E_PROXY_PORT}`;
