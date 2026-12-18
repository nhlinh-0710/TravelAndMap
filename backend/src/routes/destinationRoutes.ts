import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/connection.js';
import { normalizeVi } from '../utils/text.js';

export const destinationRouter = Router();

destinationRouter.get('/stats', (_req, res, next) => {
  try {
    const db = getDb();
    const destinations = (db.prepare('SELECT COUNT(*) as cnt FROM destinations').get() as { cnt: number }).cnt;
    const tours = (db.prepare('SELECT COUNT(*) as cnt FROM tours').get() as { cnt: number }).cnt;
    const foodSpots = (db.prepare('SELECT COUNT(*) as cnt FROM food_spots').get() as { cnt: number }).cnt;
    const companions = (db.prepare('SELECT COUNT(*) as cnt FROM companions').get() as { cnt: number }).cnt;
    const communityPosts = (db.prepare('SELECT COUNT(*) as cnt FROM community_posts').get() as { cnt: number }).cnt;

    res.json({
      destinations,
      tours,
      foodSpots,
      companions,
      communityPosts,
    });
  } catch (err) {
    next(err);
  }
});

destinationRouter.get('/', (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim().toLowerCase();
    const category = String(req.query.category || '').trim();
    const city = String(req.query.city || '').trim();

    const conditions: string[] = ['1=1'];
    const params: (string | number)[] = [];

    if (q) {
      conditions.push(
        '(norm_vi(country) LIKE ? OR norm_vi(city) LIKE ? OR norm_vi(location_name) LIKE ? OR norm_vi(description) LIKE ?)'
      );
      const wildcard = `%${normalizeVi(q)}%`;
      params.push(wildcard, wildcard, wildcard, wildcard);
    }

    if (category && category !== 'ALL') {
      conditions.push('LOWER(category) = LOWER(?)');
      params.push(category);
    }

    if (city && city !== 'ALL') {
      conditions.push('LOWER(city) = LOWER(?)');
      params.push(city);
    }

    const db = getDb();
    const sql = `SELECT * FROM destinations WHERE ${conditions.join(' AND ')} ORDER BY people_going DESC, id DESC`;
    const items = db.prepare(sql).all(...params);
    res.json(items);
  } catch (err) {
    next(err);
  }
});

const createDestinationSchema = z.object({
  country: z.string().trim().min(2),
  city: z.string().trim().min(2),
  location_name: z.string().trim().min(2),
  address: z.string().trim().optional().default(''),
  category: z.enum(['Culture', 'Food', 'Nature', 'Adventure']),
  description: z.string().trim().min(10),
  price_vnd: z.number().min(0).default(0),
  lat: z.number().min(-90).max(90).optional().default(16.0544),
  lng: z.number().min(-180).max(180).optional().default(108.2022),
  image_url: z
    .string()
    .trim()
    .url('URL hình ảnh không hợp lệ')
    .optional()
    .default('https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=900&q=80'),
});

destinationRouter.post('/', (req, res, next) => {
  try {
    const data = createDestinationSchema.parse(req.body);
    const db = getDb();

    const result = db
      .prepare(`
        INSERT INTO destinations (
          country, city, location_name, address, category,
          description, price_vnd, lat, lng, image_url
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        data.country,
        data.city,
        data.location_name,
        data.address,
        data.category,
        data.description,
        data.price_vnd,
        data.lat,
        data.lng,
        data.image_url
      );

    const created = db.prepare('SELECT * FROM destinations WHERE id = ?').get(Number(result.lastInsertRowid));
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});
