/**
 * Provide dummy values so `src/env.js` validation passes when server modules
 * are imported in unit tests. No real services are contacted - DB calls are
 * mocked in the tests that need them.
 */
process.env.DATABASE_URL ??= "postgresql://postgres:password@localhost:5432/test";
process.env.AUTH_SECRET ??= "test-secret";
process.env.AUTH_RESEND_KEY ??= "test-resend-key";
process.env.AUTH_GITHUB_ID ??= "test-github-id";
process.env.AUTH_GITHUB_SECRET ??= "test-github-secret";
process.env.AUTH_GOOGLE_ID ??= "test-google-id";
process.env.AUTH_GOOGLE_SECRET ??= "test-google-secret";
process.env.UPLOADTHING_TOKEN ??= "test-uploadthing-token";
