import { Router, Request, Response } from 'express';
import { auth } from '../middleware/auth';
import { sendBookingConfirmation } from '../services/email';
import { queryOne, queryAll, execute } from '../db-helpers';

const router = Router();

router.post('/', auth, async (req: Request, res: Response) => {
  const { timeSlotId } = req.body;

  if (!timeSlotId) {
    res.status(400).json({ error: '请选择时间段' });
    return;
  }

  const slot = queryOne("SELECT * FROM time_slots WHERE id = ?", [timeSlotId]);
  if (!slot) {
    res.status(404).json({ error: '时间段不存在' });
    return;
  }

  const bookedRow = queryOne(
    "SELECT COUNT(*) as cnt FROM bookings WHERE time_slot_id = ? AND status = 'confirmed'",
    [timeSlotId]
  );
  if ((bookedRow.cnt as number) >= (slot.capacity as number)) {
    res.status(409).json({ error: '该时间段已约满' });
    return;
  }

  const existing = queryOne(
    "SELECT id FROM bookings WHERE user_id = ? AND time_slot_id = ? AND status = 'confirmed'",
    [req.user!.id, timeSlotId]
  );
  if (existing) {
    res.status(409).json({ error: '您已预约该时间段' });
    return;
  }

  const bookingId = execute(
    "INSERT INTO bookings (user_id, time_slot_id, status) VALUES (?, ?, 'confirmed')",
    [req.user!.id, timeSlotId]
  );

  const eventInfo = queryOne(
    `SELECT e.title, e.date, ts.start_time, ts.end_time
     FROM time_slots ts JOIN events e ON ts.event_id = e.id
     WHERE ts.id = ?`,
    [timeSlotId]
  );

  const booking = {
    id: bookingId,
    user_id: req.user!.id,
    time_slot_id: timeSlotId,
    status: 'confirmed' as const,
    created_at: new Date().toISOString(),
  };

  if (eventInfo) {
    sendBookingConfirmation(
      req.user!.email,
      eventInfo.title as string,
      eventInfo.date as string,
      `${eventInfo.start_time} - ${eventInfo.end_time}`
    ).catch(() => {});
  }

  res.status(201).json({ booking });
});

router.get('/my', auth, (req: Request, res: Response) => {
  const bookings = queryAll(
    `SELECT
      bk.id, bk.user_id, bk.time_slot_id, bk.status, bk.created_at,
      ts.start_time, ts.end_time, ts.capacity,
      e.title as event_title, e.date as event_date, e.location as event_location
     FROM bookings bk
     JOIN time_slots ts ON bk.time_slot_id = ts.id
     JOIN events e ON ts.event_id = e.id
     WHERE bk.user_id = ?
     ORDER BY e.date ASC, ts.start_time ASC`,
    [req.user!.id]
  );

  res.json({ bookings });
});

router.delete('/:id', auth, (req: Request, res: Response) => {
  const booking = queryOne(
    "SELECT * FROM bookings WHERE id = ? AND user_id = ?",
    [req.params.id, req.user!.id]
  );

  if (!booking) {
    res.status(404).json({ error: '预约记录不存在' });
    return;
  }

  execute("UPDATE bookings SET status = 'cancelled' WHERE id = ?", [req.params.id]);
  res.json({ message: '预约已取消' });
});

export default router;
