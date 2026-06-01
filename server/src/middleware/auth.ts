import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { getDb } from '../database';
import { User } from '../types';

const JWT_SECRET = process.env.JWT_SECRET || 'event-reservation-secret-dev';

declare global {
  namespace Express {
    interface Request {
      user?: User;
    }
  }
}

export function signToken(user: any): string {
  return jwt.sign({ userId: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
}

// Optional auth — attaches user if token present, never blocks
export function softAuth(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) { next(); return; }
  const token = header.slice(7);
  try {
    const payload = jwt.verify(token, JWT_SECRET) as { userId: number; role: string };
    const db = getDb();
    const row = db.prepare("SELECT id, username, email, role, created_at FROM users WHERE id = ?").get([payload.userId]) as any;
    if (row) {
      req.user = { id: row[0], username: row[1], email: row[2], role: row[3], created_at: row[4] };
    }
  } catch { /* ignore invalid tokens */ }
  next();
}

export function auth(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: '请先登录' });
    return;
  }

  const token = header.slice(7);
  try {
    const payload = jwt.verify(token, JWT_SECRET) as { userId: number; role: string };
    const db = getDb();
    const row = db.prepare("SELECT id, username, email, role, created_at FROM users WHERE id = ?").get([payload.userId]) as any;
    if (!row) {
      res.status(401).json({ error: '用户不存在' });
      return;
    }
    req.user = {
      id: row[0],
      username: row[1],
      email: row[2],
      role: row[3],
      created_at: row[4],
    };
    next();
  } catch {
    res.status(401).json({ error: '登录已过期，请重新登录' });
  }
}
