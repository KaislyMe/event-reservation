import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { initDatabase } from './database';
import authRoutes from './routes/auth';
import wechatRoutes from './routes/wechat';
import eventRoutes from './routes/events';
import bookingRoutes from './routes/bookings';
import adminRoutes from './routes/admin';

const PORT = process.env.PORT || 3001;
const UPLOADS_DIR = process.env.UPLOADS_DIR || path.join(import.meta.dirname, '..', 'uploads');

// In production, serve built client files
const STATIC_DIR = path.join(import.meta.dirname, '..', '..', 'client', 'dist');
const hasStatic = fs.existsSync(path.join(STATIC_DIR, 'index.html'));

async function main() {
  await initDatabase();
  console.log('[DB] 数据库初始化完成');

  const app = express();

  app.use(cors());
  app.use(express.json());

  // Serve uploaded files
  app.use('/uploads', express.static(UPLOADS_DIR));

  // Routes
  app.use('/api/auth', authRoutes);
  app.use('/api/auth/wechat', wechatRoutes);
  app.use('/api/events', eventRoutes);
  app.use('/api/bookings', bookingRoutes);
  app.use('/api/admin', adminRoutes);

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  // Serve built frontend in production
  if (hasStatic) {
    console.log('[STATIC] Serving client from', STATIC_DIR);
    app.use(express.static(STATIC_DIR));
    app.get('*', (req, res) => {
      if (!req.path.startsWith('/api') && !req.path.startsWith('/uploads')) {
        res.sendFile(path.join(STATIC_DIR, 'index.html'));
      }
    });
  }

  // Global error handler
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error('[ERROR]', err);
    res.status(500).json({ error: '服务器内部错误' });
  });

  app.listen(PORT, () => {
    console.log(`[SERVER] 服务器已启动: http://localhost:${PORT}`);
    if (hasStatic) console.log(`[SERVER] 前端页面: http://localhost:${PORT}`);
    console.log(`[SERVER] 默认管理员账号: admin / admin123`);
  });
}

main().catch((err) => {
  console.error('启动失败:', err);
  process.exit(1);
});
