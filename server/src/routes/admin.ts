import { Router, Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import crypto from 'crypto';
import { auth } from '../middleware/auth';
import { admin } from '../middleware/admin';
import { queryOne, queryAll, execute, count } from '../db-helpers';

const UPLOADS_DIR = process.env.UPLOADS_DIR || path.join(import.meta.dirname, '..', '..', 'uploads');

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOADS_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.jpg';
    cb(null, crypto.randomBytes(16).toString('hex') + ext);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = /\.(jpg|jpeg|png|gif|webp)$/i;
    if (allowed.test(path.extname(file.originalname))) cb(null, true);
    else cb(new Error('仅支持 JPG、PNG、GIF、WebP 格式'));
  },
});

const router = Router();
router.use(auth, admin);

// Upload
router.post('/upload', (req: Request, res: Response) => {
  upload.single('image')(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') { res.status(400).json({ error: '文件大小不能超过 5MB' }); return; }
        res.status(400).json({ error: '上传失败' }); return;
      }
      res.status(400).json({ error: err.message }); return;
    }
    if (!req.file) { res.status(400).json({ error: '请选择要上传的图片' }); return; }
    res.json({ url: `/uploads/${req.file.filename}`, filename: req.file.filename });
  });
});

// Stats
router.get('/stats', (req: Request, res: Response) => {
  const totalUsers = count("SELECT COUNT(*) as cnt FROM users", []);
  const totalEvents = count("SELECT COUNT(*) as cnt FROM events", []);
  const totalBookings = count("SELECT COUNT(*) as cnt FROM bookings WHERE status = 'confirmed'", []);

  // Booking trend (last 7 days)
  const trend = queryAll(
    `SELECT date(created_at) as day, COUNT(*) as cnt
     FROM bookings WHERE created_at >= datetime('now', '-7 days')
     GROUP BY date(created_at) ORDER BY day ASC`, []
  );

  const recentBookings = queryAll(
    `SELECT bk.*, u.username, u.email, e.title as event_title, ts.start_time, ts.end_time
     FROM bookings bk JOIN users u ON bk.user_id = u.id
     JOIN time_slots ts ON bk.time_slot_id = ts.id
     JOIN events e ON ts.event_id = e.id
     ORDER BY bk.created_at DESC LIMIT 10`, []
  );

  res.json({ totalUsers, totalEvents, totalBookings, bookingTrend: trend, recentBookings });
});

// Events CRUD
router.get('/events', (req: Request, res: Response) => {
  const events = queryAll(
    `SELECT e.*, u.username as creator_name
     FROM events e JOIN users u ON e.created_by = u.id
     ORDER BY e.date DESC`, []
  );
  res.json({ events });
});

router.post('/events', (req: Request, res: Response) => {
  const { title, description, location, date, image_url, status, slots } = req.body;
  if (!title || !location || !date) { res.status(400).json({ error: '请填写活动名称、地点和日期' }); return; }

  const eventId = execute(
    "INSERT INTO events (title, description, location, date, image_url, status, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)",
    [title, description || '', location, date, image_url || null, status || 'published', req.user!.id]
  );

  if (slots && Array.isArray(slots)) {
    for (const slot of slots) {
      execute("INSERT INTO time_slots (event_id, start_time, end_time, capacity) VALUES (?, ?, ?, ?)", [
        eventId, slot.start_time, slot.end_time, slot.capacity || 1
      ]);
    }
  }
  res.status(201).json({ message: '活动创建成功', eventId });
});

router.put('/events/:id', (req: Request, res: Response) => {
  const { title, description, location, date, image_url, status, slots } = req.body;
  const existing = queryOne("SELECT id FROM events WHERE id = ?", [req.params.id]);
  if (!existing) { res.status(404).json({ error: '活动不存在' }); return; }

  execute(
    "UPDATE events SET title=?, description=?, location=?, date=?, image_url=?, status=?, updated_at=datetime('now','localtime') WHERE id=?",
    [title, description || '', location, date, image_url || null, status || 'published', req.params.id]
  );

  if (slots && Array.isArray(slots)) {
    execute("DELETE FROM time_slots WHERE event_id = ?", [req.params.id]);
    for (const slot of slots) {
      execute("INSERT INTO time_slots (event_id, start_time, end_time, capacity) VALUES (?, ?, ?, ?)", [
        req.params.id, slot.start_time, slot.end_time, slot.capacity || 1
      ]);
    }
  }
  res.json({ message: '活动更新成功' });
});

router.delete('/events/:id', (req: Request, res: Response) => {
  execute("DELETE FROM events WHERE id = ?", [req.params.id]);
  res.json({ message: '活动已删除' });
});

// Slots
router.post('/events/:id/slots', (req: Request, res: Response) => {
  const { start_time, end_time, capacity } = req.body;
  const event = queryOne("SELECT id FROM events WHERE id = ?", [req.params.id]);
  if (!event) { res.status(404).json({ error: '活动不存在' }); return; }
  execute("INSERT INTO time_slots (event_id, start_time, end_time, capacity) VALUES (?, ?, ?, ?)", [
    req.params.id, start_time, end_time, capacity || 1
  ]);
  res.status(201).json({ message: '时间段添加成功' });
});

router.put('/slots/:id', (req: Request, res: Response) => {
  const { start_time, end_time, capacity } = req.body;
  execute("UPDATE time_slots SET start_time=?, end_time=?, capacity=? WHERE id=?", [start_time, end_time, capacity, req.params.id]);
  res.json({ message: '时间段更新成功' });
});

router.delete('/slots/:id', (req: Request, res: Response) => {
  execute("DELETE FROM time_slots WHERE id = ?", [req.params.id]);
  res.json({ message: '时间段已删除' });
});

// Bookings
router.get('/bookings', (req: Request, res: Response) => {
  const bookings = queryAll(
    `SELECT bk.*, u.username, u.email, e.title as event_title, e.date as event_date, ts.start_time, ts.end_time
     FROM bookings bk JOIN users u ON bk.user_id = u.id
     JOIN time_slots ts ON bk.time_slot_id = ts.id
     JOIN events e ON ts.event_id = e.id
     ORDER BY bk.created_at DESC`, []
  );
  res.json({ bookings });
});

router.put('/bookings/:id', (req: Request, res: Response) => {
  const { status } = req.body;
  if (!status || !['confirmed', 'cancelled'].includes(status)) { res.status(400).json({ error: '无效的预约状态' }); return; }
  execute("UPDATE bookings SET status = ? WHERE id = ?", [status, req.params.id]);
  res.json({ message: '预约状态更新成功' });
});

// Export bookings CSV
router.get('/export-bookings', (req: Request, res: Response) => {
  const { eventId } = req.query;
  let sql = `SELECT bk.id, u.username, u.email, e.title as event_title, e.date as event_date,
    ts.start_time, ts.end_time, bk.status, bk.created_at
    FROM bookings bk JOIN users u ON bk.user_id = u.id
    JOIN time_slots ts ON bk.time_slot_id = ts.id
    JOIN events e ON ts.event_id = e.id`;
  const params: any[] = [];
  if (eventId) { sql += " WHERE e.id = ?"; params.push(eventId); }
  sql += " ORDER BY bk.created_at DESC";

  const rows = queryAll(sql, params);

  const header = 'ID,用户,邮箱,活动,日期,开始时间,结束时间,状态,预约时间';
  const csvRows = rows.map((r: any) =>
    `${r.id},"${r.username}","${r.email}","${r.event_title}","${r.event_date}","${r.start_time}","${r.end_time}","${r.status}","${r.created_at}"`
  );

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename=bookings-export-${new Date().toISOString().slice(0, 10)}.csv`);
  // Add BOM for Excel
  res.send('﻿' + header + '\n' + csvRows.join('\n'));
});

// Users
router.get('/users', (req: Request, res: Response) => {
  const users = queryAll("SELECT id, username, email, role, wechat_openid, created_at FROM users ORDER BY created_at DESC", []);
  res.json({ users });
});

router.put('/users/:id/role', (req: Request, res: Response) => {
  const { role } = req.body;
  if (!role || !['user', 'admin'].includes(role)) { res.status(400).json({ error: '无效的角色' }); return; }

  // Cannot change own role
  if (Number(req.params.id) === req.user!.id) {
    res.status(403).json({ error: '不能修改自己的管理员权限' });
    return;
  }

  // Check how many admins remain — prevent removing the last admin
  const targetUser = queryOne("SELECT role FROM users WHERE id = ?", [req.params.id]);
  if (!targetUser) { res.status(404).json({ error: '用户不存在' }); return; }

  if (targetUser.role === 'admin' && role === 'user') {
    const adminCount = count("SELECT COUNT(*) as cnt FROM users WHERE role = 'admin'", []);
    if (adminCount <= 1) {
      res.status(403).json({ error: '系统中至少需要保留一个管理员' });
      return;
    }
  }

  execute("UPDATE users SET role = ? WHERE id = ?", [role, req.params.id]);
  res.json({ message: '角色更新成功' });
});

export default router;
