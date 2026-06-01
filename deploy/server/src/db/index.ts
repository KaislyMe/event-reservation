import { drizzle } from 'drizzle-orm/better-sqlite3';
import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

// For local dev: use SQLite via better-sqlite3
// For production: switch to 'pg' driver (see db.pg.ts)

const DB_PATH = path.join(import.meta.dirname, '..', '..', '..', 'data', 'reservation.db');

function createSqliteDb() {
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const sqlite = new Database(DB_PATH);
  sqlite.pragma('journal_mode = WAL');
  sqlite.pragma('foreign_keys = ON');
  return sqlite;
}

const sqlite = createSqliteDb();
export const db = drizzle(sqlite);

export async function initDb() {
  // Drizzle handles schema creation via migrations
  // For first run, run: npx drizzle-kit push
  console.log('[DB] SQLite connected:', DB_PATH);
}
