import { randomBytes } from 'node:crypto';

// Local route emulation only. Never require real environment credentials.
process.env.VERCEL = '1';
process.env.VERCEL_ENV = 'preview';
process.env.MORALES_DEMO_SIGNING_KEY = randomBytes(32).toString('hex');
await import('./test.mjs');
