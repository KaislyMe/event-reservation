import initSqlJs, { Database } from 'sql.js';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';

const DATA_DIR = process.env.DATA_DIR || path.join(import.meta.dirname, '..', '..', 'data');
const DB_PATH = path.join(DATA_DIR, 'reservation.db');

let db: Database;

export function getDb(): Database {
  return db;
}

async function saveDb() {
  const data = db.export();
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(DB_PATH, Buffer.from(data));
}

function migrate() {
  // Add columns that may not exist in older DB versions
  const migrations = [
    "ALTER TABLE events ADD COLUMN status TEXT NOT NULL DEFAULT 'published'",
    "ALTER TABLE users ADD COLUMN wechat_openid TEXT",
    "ALTER TABLE users ADD COLUMN wechat_unionid TEXT",
    "ALTER TABLE users ADD COLUMN updated_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))",
  ];
  for (const sql of migrations) {
    try { db.run(sql); } catch { /* column already exists */ }
  }
}

export async function initDatabase(): Promise<void> {
  const SQL = await initSqlJs();

  if (fs.existsSync(DB_PATH)) {
    const buffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }

  db.run('PRAGMA foreign_keys = ON');

  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user' CHECK(role IN ('user','admin')),
      created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      location TEXT NOT NULL,
      date TEXT NOT NULL,
      image_url TEXT,
      created_by INTEGER NOT NULL REFERENCES users(id),
      created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS time_slots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      capacity INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id),
      time_slot_id INTEGER NOT NULL REFERENCES time_slots(id),
      status TEXT NOT NULL DEFAULT 'confirmed' CHECK(status IN ('confirmed','cancelled')),
      created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
      UNIQUE(user_id, time_slot_id)
    )
  `);

  // Run migrations for new columns
  migrate();

  await saveDb();

  // Seed admin user
  let adminResult = db.exec("SELECT COUNT(*) as cnt FROM users WHERE role = 'admin'");
  let adminCnt = adminResult[0]?.values[0][0] as number || 0;
  if (adminCnt === 0) {
    const hash = await bcrypt.hash('admin123', 10);
    db.run("INSERT INTO users (username, email, password_hash, role) VALUES (?, ?, ?, ?)", [
      'admin', 'admin@example.com', hash, 'admin'
    ]);
    await saveDb();
    console.log('[DB] Seeded admin user: admin / admin123');
  }

  // Seed sample events
  let eventResult = db.exec("SELECT COUNT(*) as cnt FROM events");
  let eventCnt = eventResult[0]?.values[0][0] as number || 0;
  if (eventCnt === 0) {
    const adminUserResult = db.exec("SELECT id FROM users WHERE role = 'admin' LIMIT 1");
    const adminId = adminUserResult[0]?.values[0][0] as number;

    const sampleEvents = [
      {
        title: '2026 科技创新峰会',
        description: '汇聚行业领袖，探讨人工智能、量子计算与未来科技发展趋势。',
        location: '北京国际会议中心', date: '2026-06-15',
        slots: [{ start: '09:00', end: '10:00', cap: 100 }, { start: '10:30', end: '11:30', cap: 100 }, { start: '14:00', end: '15:00', cap: 80 }],
      },
      {
        title: '城市音乐节',
        description: '年度最大户外音乐盛宴，汇聚国内外知名乐队与独立音乐人。',
        location: '上海世博公园', date: '2026-07-20',
        slots: [{ start: '14:00', end: '16:00', cap: 500 }, { start: '16:30', end: '18:30', cap: 500 }, { start: '19:00', end: '21:00', cap: 500 }, { start: '21:30', end: '23:00', cap: 300 }],
      },
      {
        title: '创业工作坊：从零到一',
        description: '面向初创团队与创业者的实战工作坊，涵盖产品设计、商业模式与融资策略。',
        location: '深圳湾创业广场', date: '2026-08-05',
        slots: [{ start: '09:00', end: '12:00', cap: 30 }, { start: '14:00', end: '17:00', cap: 30 }],
      },
    ];

    for (const ev of sampleEvents) {
      db.run(
        "INSERT INTO events (title, description, location, date, created_by, status) VALUES (?, ?, ?, ?, ?, 'published')",
        [ev.title, ev.description, ev.location, ev.date, adminId]
      );
      const idResult = db.exec("SELECT last_insert_rowid()");
      const eventId = idResult[0].values[0][0] as number;
      for (const slot of ev.slots) {
        db.run("INSERT INTO time_slots (event_id, start_time, end_time, capacity) VALUES (?, ?, ?, ?)", [
          eventId, slot.start, slot.end, slot.cap
        ]);
      }
    }
    await saveDb();
    console.log('[DB] Seeded 3 sample events');
  }
}
