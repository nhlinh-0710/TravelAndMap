import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/connection.js';
import { calculateTripBudget } from '../services/costCalculatorService.js';

export const plannerRouter = Router();

plannerRouter.get('/schedules', (_req, res, next) => {
  try {
    const db = getDb();
    const rows = db.prepare('SELECT * FROM trip_schedules ORDER BY arrival_date ASC, time_slot ASC, id DESC').all();
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

const scheduleSchema = z.object({
  destination: z.string().trim().min(2, 'Vui lòng nhập điểm đến hoặc khách sạn'),
  arrival_date: z.string().min(4, 'Vui lòng chọn ngày đến'),
  departure_date: z.string().min(4, 'Vui lòng chọn ngày về'),
  time_slot: z.string().trim().min(2, 'Vui lòng nhập khung thời gian'),
  activity: z.string().trim().min(2, 'Vui lòng nhập hoạt động dự kiến'),
  estimated_cost_vnd: z.number().min(0).optional().default(0),
});

plannerRouter.post('/schedules', (req, res, next) => {
  try {
    const data = scheduleSchema.parse(req.body);
    const db = getDb();
    const result = db
      .prepare(`
        INSERT INTO trip_schedules (destination, arrival_date, departure_date, time_slot, activity, estimated_cost_vnd)
        VALUES (?, ?, ?, ?, ?, ?)
      `)
      .run(
        data.destination,
        data.arrival_date,
        data.departure_date,
        data.time_slot,
        data.activity,
        data.estimated_cost_vnd
      );
    const created = db.prepare('SELECT * FROM trip_schedules WHERE id = ?').get(Number(result.lastInsertRowid));
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

plannerRouter.delete('/schedules/:id', (req, res, next) => {
  try {
    const db = getDb();
    db.prepare('DELETE FROM trip_schedules WHERE id = ?').run(Number(req.params.id));
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

const estimateSchema = z.object({
  durationTier: z.string().default('2-3 Ngày'),
  customDays: z.number().int().min(1).max(365).optional(),
  guestsCount: z.number().int().min(1).max(50).optional().default(1),
  accommodationType: z.string().default('Khách Sạn'),
  transportType: z.string().default('Máy Bay'),
});

plannerRouter.post('/estimate-cost', (req, res, next) => {
  try {
    const input = estimateSchema.parse(req.body);
    res.json(calculateTripBudget(input));
  } catch (err) {
    next(err);
  }
});

plannerRouter.get('/seasonal', (req, res, next) => {
  try {
    const citySlug = String(req.query.city || 'da-lat').trim();
    const month = req.query.month ? Number(req.query.month) : undefined;
    const db = getDb();

    if (month && month >= 1 && month <= 12) {
      const row = db
        .prepare('SELECT * FROM seasonal_guides WHERE city_slug = ? AND month = ?')
        .get(citySlug, month);
      res.json(row ? [row] : []);
      return;
    }

    const rows = db
      .prepare('SELECT * FROM seasonal_guides WHERE city_slug = ? ORDER BY month ASC')
      .all(citySlug);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

plannerRouter.get('/transport', (req, res, next) => {
  try {
    const citySlug = String(req.query.city || '').trim();
    const db = getDb();

    if (citySlug && citySlug !== 'ALL') {
      const rows = db.prepare('SELECT * FROM transport_guides WHERE city_slug = ?').all(citySlug);
      res.json(rows);
      return;
    }

    const rows = db.prepare('SELECT * FROM transport_guides ORDER BY city_slug, id').all();
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

plannerRouter.get('/notes', (_req, res, next) => {
  try {
    const db = getDb();
    const rows = db.prepare('SELECT * FROM trip_notes ORDER BY id DESC').all();
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

const noteSchema = z.object({
  author_name: z.string().trim().min(2, 'Vui lòng nhập tên'),
  email: z.string().trim().email('Email không hợp lệ'),
  location: z.string().trim().min(2, 'Vui lòng nhập địa điểm'),
  content: z.string().trim().min(5, 'Vui lòng nhập nội dung ghi chú'),
});

plannerRouter.post('/notes', (req, res, next) => {
  try {
    const data = noteSchema.parse(req.body);
    const db = getDb();
    const result = db
      .prepare('INSERT INTO trip_notes (author_name, email, location, content) VALUES (?, ?, ?, ?)')
      .run(data.author_name, data.email, data.location, data.content);
    const created = db.prepare('SELECT * FROM trip_notes WHERE id = ?').get(Number(result.lastInsertRowid));
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

plannerRouter.delete('/notes/:id', (req, res, next) => {
  try {
    const db = getDb();
    db.prepare('DELETE FROM trip_notes WHERE id = ?').run(Number(req.params.id));
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});
