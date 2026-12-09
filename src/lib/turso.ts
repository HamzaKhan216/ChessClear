import { createClient } from '@libsql/client';

const url = process.env.TURSO_DATABASE_URL
const authToken = process.env.TURSO_AUTH_TOKEN

if (!url) {
  throw new Error('TURSO_DATABASE_URL environment variable is not set. Configure it in your deployment platform (Vercel, etc.) for puzzle features to work.')
}

export const db = createClient({
  url,
  authToken,
});
