import { defineConfig } from 'drizzle-kit';
import * as dotenv from 'dotenv';

if (
  process.env.DB_REQUIRE_EXPLICIT_URL === '1' &&
  !process.env.DATABASE_URL?.trim()
) {
  throw new Error('Set DATABASE_URL explicitly before running db:sync-schema');
}

dotenv.config({ path: '.env.local' });

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL not found in environment');
}

export default defineConfig({
  schema: './lib/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: { url: process.env.DATABASE_URL },
  verbose: true,
  strict: true,
});
