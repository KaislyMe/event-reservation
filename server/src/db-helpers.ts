import { getDb } from './database';

export function queryOne(sql: string, params: any[] = []): any | null {
  const stmt = getDb().prepare(sql);
  stmt.bind(params);
  let row = null;
  if (stmt.step()) row = stmt.getAsObject();
  stmt.free();
  return row;
}

export function queryAll(sql: string, params: any[] = []): any[] {
  const stmt = getDb().prepare(sql);
  stmt.bind(params);
  const rows: any[] = [];
  while (stmt.step()) rows.push(stmt.getAsObject());
  stmt.free();
  return rows;
}

export function execute(sql: string, params: any[] = []): number {
  getDb().run(sql, params);
  const result = getDb().exec("SELECT last_insert_rowid()");
  return result[0].values[0][0] as number;
}

export function count(sql: string, params: any[] = []): number {
  const row = queryOne(sql, params);
  return row ? (row.cnt as number) : 0;
}
