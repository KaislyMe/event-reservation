import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { auth, signToken } from '../middleware/auth';
import { queryOne, execute } from '../db-helpers';

const router = Router();

router.post('/register', async (req: Request, res: Response) => {
  const { username, email, password } = req.body;

  if (!username || !email || !password) {
    res.status(400).json({ error: '请填写所有必填字段' });
    return;
  }
  if (username.length < 2 || username.length > 20) {
    res.status(400).json({ error: '用户名长度应为 2-20 个字符' });
    return;
  }
  if (password.length < 6) {
    res.status(400).json({ error: '密码长度不能少于 6 个字符' });
    return;
  }

  const existingUser = queryOne("SELECT id FROM users WHERE username = ? OR email = ?", [username, email]);
  if (existingUser) {
    res.status(409).json({ error: '用户名或邮箱已被注册' });
    return;
  }

  const hash = await bcrypt.hash(password, 10);
  const userId = execute(
    "INSERT INTO users (username, email, password_hash, role) VALUES (?, ?, ?, 'user')",
    [username, email, hash]
  );

  const user = {
    id: userId,
    username,
    email,
    role: 'user' as const,
    created_at: new Date().toISOString(),
  };

  const token = signToken(user);
  res.status(201).json({ token, user });
});

router.post('/login', async (req: Request, res: Response) => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400).json({ error: '请输入邮箱和密码' });
    return;
  }

  const row = queryOne("SELECT id, username, email, password_hash, role, created_at FROM users WHERE email = ?", [email]);

  if (!row) {
    res.status(401).json({ error: '邮箱或密码错误' });
    return;
  }

  const valid = await bcrypt.compare(password, row.password_hash as string);
  if (!valid) {
    res.status(401).json({ error: '邮箱或密码错误' });
    return;
  }

  const user = {
    id: row.id as number,
    username: row.username as string,
    email: row.email as string,
    role: row.role as 'user' | 'admin',
    created_at: row.created_at as string,
  };

  const token = signToken(user);
  res.json({ token, user });
});

router.get('/me', auth, (req: Request, res: Response) => {
  res.json({ user: req.user });
});

export default router;
