import { Router, Request, Response } from 'express';
import { queryOne, queryAll, count } from '../db-helpers';
import { softAuth } from '../middleware/auth';

const router = Router();
router.use(softAuth);

router.get('/', (req: Request, res: Response) => {
  const { search, date, status, page, pageSize } = req.query;

  let where = "WHERE e.status = 'published'";
  const params: any[] = [];

  // Admin can see non-published events
  if (req.user?.role === 'admin' && status) {
    where = 'WHERE 1=1';
    if (status !== 'all') { where = "WHERE e.status = ?"; params.push(status); }
  }

  if (search) {
    where += " AND (e.title LIKE ? OR e.description LIKE ? OR e.location LIKE ?)";
    const s = `%${search}%`;
    params.push(s, s, s);
  }
  if (date) {
    where += " AND e.date = ?";
    params.push(date);
  }

  const total = count(`SELECT COUNT(*) as cnt FROM events e ${where}`, params);

  let sql = `
    SELECT e.*, u.username as creator_name
    FROM events e JOIN users u ON e.created_by = u.id
    ${where} ORDER BY e.date ASC
  `;

  const p = parseInt(page as string) || 1;
  const ps = parseInt(pageSize as string) || 20;
  sql += ` LIMIT ${ps} OFFSET ${(p - 1) * ps}`;

  const events = queryAll(sql, params);

  const enriched = events.map((row: any) => {
    const bookingCount = count(
      "SELECT COUNT(*) as cnt FROM bookings bk JOIN time_slots ts ON bk.time_slot_id = ts.id WHERE ts.event_id = ? AND bk.status = 'confirmed'",
      [row.id]
    );
    return {
      id: row.id, title: row.title, description: row.description,
      location: row.location, date: row.date, image_url: row.image_url,
      status: row.status || 'published',
      created_by: row.created_by, creator_name: row.creator_name,
      created_at: row.created_at, updated_at: row.updated_at,
      booking_count: bookingCount,
    };
  });

  res.json({ events: enriched, total, page: p, pageSize: ps });
});

router.get('/:id', (req: Request, res: Response) => {
  const eventRow = queryOne(
    `SELECT e.*, u.username as creator_name
     FROM events e JOIN users u ON e.created_by = u.id
     WHERE e.id = ?`,
    [req.params.id]
  );
  if (!eventRow) { res.status(404).json({ error: '活动不存在' }); return; }

  const slots = queryAll("SELECT * FROM time_slots WHERE event_id = ? ORDER BY start_time", [req.params.id]);
  const enrichedSlots = slots.map((slot: any) => {
    const booked = count("SELECT COUNT(*) as cnt FROM bookings WHERE time_slot_id = ? AND status = 'confirmed'", [slot.id]);
    return { ...slot, remaining: (slot.capacity as number) - booked };
  });

  res.json({
    event: {
      id: eventRow.id, title: eventRow.title, description: eventRow.description,
      location: eventRow.location, date: eventRow.date, image_url: eventRow.image_url,
      status: eventRow.status || 'published',
      created_by: eventRow.created_by, creator_name: eventRow.creator_name,
      created_at: eventRow.created_at, updated_at: eventRow.updated_at,
    },
    slots: enrichedSlots,
  });
});

export default router;
