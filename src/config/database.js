import postgres from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';
import * as schema from '../db/schema.js';
import dotenv from 'dotenv';

dotenv.config();

let client;
let db;

/**
 * Get or create the database connection
 * @returns {import('drizzle-orm/postgres-js').PostgresJsDatabase}
 */
export function getDb() {
  if (!db) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error('DATABASE_URL não definida no arquivo .env');
    }
    client = postgres(connectionString, {
      max: 1,
      idle_timeout: 20,
      connect_timeout: 10,
    });
    db = drizzle(client, { schema });
  }
  return db;
}

/**
 * Close the database connection
 */
export async function closeDb() {
  if (client) {
    await client.end();
    client = null;
    db = null;
  }
}

export default getDb;
