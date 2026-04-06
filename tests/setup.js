import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { closeDb, getDb } from '../src/config/database.js';
import { join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const MIGRATIONS_FOLDER = join(__dirname, '../src/db/migrations');

/**
 * Set up an in-memory test database with migrations applied.
 * Must be called before any requests are made.
 */
export function setupTestDb() {
  process.env.JWT_SECRET = 'test_secret_key_for_jest';
  process.env.JWT_EXPIRES_IN = '7d';
  process.env.NODE_ENV = 'test';
  process.env.DB_PATH = ':memory:';

  // Close any existing connection so getDb() creates a fresh one
  closeDb();

  const db = getDb();
  migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });

  return db;
}

export { closeDb };
