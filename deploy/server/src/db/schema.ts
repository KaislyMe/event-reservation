import { sqliteTable, text, integer, uniqueIndex } from 'drizzle-orm/sqlite-core';

export const users = sqliteTable('users', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  username: text('username').notNull().unique(),
  email: text('email').unique(),
  passwordHash: text('password_hash').notNull(),
  wechatOpenid: text('wechat_openid').unique(),
  wechatUnionid: text('wechat_unionid'),
  role: text('role', { enum: ['user', 'admin'] }).notNull().default('user'),
  createdAt: text('created_at').notNull().default('(datetime(\'now\',\'localtime\'))'),
  updatedAt: text('updated_at').notNull().default('(datetime(\'now\',\'localtime\'))'),
});

export const events = sqliteTable('events', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  title: text('title').notNull(),
  description: text('description'),
  location: text('location').notNull(),
  date: text('date').notNull(),
  imageUrl: text('image_url'),
  status: text('status', { enum: ['draft', 'published', 'cancelled'] }).notNull().default('published'),
  createdBy: integer('created_by').notNull().references(() => users.id),
  createdAt: text('created_at').notNull().default('(datetime(\'now\',\'localtime\'))'),
  updatedAt: text('updated_at').notNull().default('(datetime(\'now\',\'localtime\'))'),
});

export const timeSlots = sqliteTable('time_slots', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  eventId: integer('event_id').notNull().references(() => events.id, { onDelete: 'cascade' }),
  startTime: text('start_time').notNull(),
  endTime: text('end_time').notNull(),
  capacity: integer('capacity').notNull().default(1),
  createdAt: text('created_at').notNull().default('(datetime(\'now\',\'localtime\'))'),
});

export const bookings = sqliteTable('bookings', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: integer('user_id').notNull().references(() => users.id),
  timeSlotId: integer('time_slot_id').notNull().references(() => timeSlots.id),
  status: text('status', { enum: ['confirmed', 'cancelled'] }).notNull().default('confirmed'),
  createdAt: text('created_at').notNull().default('(datetime(\'now\',\'localtime\'))'),
}, (table) => ({
  uniqueBooking: uniqueIndex('idx_user_slot').on(table.userId, table.timeSlotId),
}));
