import pg from 'pg';
import { config } from './config.js';

export function createPool() {
  if (!config.databaseUrl) {
    throw new Error('DATABASE_URL est absente : impossible de joindre PostgreSQL.');
  }
  return new pg.Pool({
    connectionString: config.databaseUrl,
    ssl: config.databaseSsl ? { rejectUnauthorized: false } : false,
    max: 5,
  });
}
