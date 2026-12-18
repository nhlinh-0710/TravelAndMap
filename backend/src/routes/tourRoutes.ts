import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/connection.js';
import { AppError } from '../middleware/errorHandler.js';

export const tourRouter = Router();

interface RawTourRow {
  id: number;
  slug: string;
  title: string;
  city: string;
  country: string;
  duration: string;
  departure_from: string;
  price_vnd: number;
  category: string;
  rating: number;
  summary: string;
  itinerary_json: string;
  included_json: string;
  excluded_json: string;
  payment_policy: string;
  cancellation_policy: string;
  lat: number;
  lng: number;
  image_url: string;
}

function mapTourRow(row: RawTourRow) {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    city: row.city,
    country: row.country,
    duration: row.duration,
    departure_from: row.departure_from,
    price_vnd: row.price_vnd,
    category: row.category,
    rating: row.rating,
    summary: row.summary,
    itinerary: JSON.parse(row.itinerary_json),
    included: JSON.parse(row.included_json),
    excluded: JSON.parse(row.excluded_json),
    payment_policy: row.payment_policy,
    cancellation_policy: row.cancellation_policy,
    lat: row.lat,
    lng: row.lng,
    image_url: row.image_url,
  };
}

tourRouter.get('/', (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim().toLowerCase();
    const category = String(req.query.category || '').trim();
    const db = getDb();

    const conditions: string[] = ['1=1'];
    const params: string[] = [];

    if (q) {
      conditions.push('(LOWER(title) LIKE ? OR LOWER(city) LIKE ? OR LOWER(summary) LIKE ?)');
      const wildcard = `%${q}%`;
      params.push(wildcard, wildcard, wildcard);
    }
    if (category && category !== 'ALL') {
      conditions.push('LOWER(category) LIKE LOWER(?)');
      params.push(`%${category}%`);
    }

    const rows = db
      .prepare(`SELECT * FROM tours WHERE ${conditions.join(' AND ')} ORDER BY id ASC`)
      .all(...params) as unknown as RawTourRow[];

    res.json(rows.map(mapTourRow));
  } catch (err) {
    next(err);
  }
});

tourRouter.get('/bookings', (_req, res, next) => {
  try {
    const db = getDb();
    const bookings = db.prepare('SELECT * FROM tour_bookings ORDER BY id DESC').all();
    res.json(bookings);
  } catch (err) {
    next(err);
  }
});

const createBookingSchema = z.object({
  tour_id: z.number().int().positive(),
  full_name: z.string().trim().min(2, 'Vui lòng nhập họ và tên'),
  phone_number: z.string().trim().min(8, 'Số điện thoại không hợp lệ'),
  email: z.string().trim().email('Email không hợp lệ'),
  id_card: z.string().trim().min(6, 'Vui lòng nhập CCCD/CMND hoặc Hộ chiếu'),
  address: z.string().trim().min(2, 'Vui lòng nhập địa chỉ'),
  departure_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày khởi hành phải theo định dạng YYYY-MM-DD'),
  guests_count: z.number().int().min(1, 'Số lượng khách tối thiểu là 1').max(50),
  payment_method: z.enum(['card', 'bank_qr']),
  notes: z.string().optional().default(''),
});

tourRouter.post('/bookings', (req, res, next) => {
  try {
    const data = createBookingSchema.parse(req.body);
    const db = getDb();

    const tour = db.prepare('SELECT id, title, price_vnd FROM tours WHERE id = ?').get(data.tour_id) as
      | { id: number; title: string; price_vnd: number }
      | undefined;

    if (!tour) {
      throw new AppError(404, 'Không tìm thấy tour du lịch đã chọn.');
    }

    const totalPrice = tour.price_vnd * data.guests_count;

    const result = db
      .prepare(`
        INSERT INTO tour_bookings (
          tour_id, tour_title, full_name, phone_number, email, id_card,
          address, departure_date, guests_count, unit_price_vnd, total_price_vnd,
          payment_method, payment_status, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'paid', ?)
      `)
      .run(
        tour.id,
        tour.title,
        data.full_name,
        data.phone_number,
        data.email,
        data.id_card,
        data.address,
        data.departure_date,
        data.guests_count,
        tour.price_vnd,
        totalPrice,
        data.payment_method,
        data.notes
      );

    const created = db
      .prepare('SELECT * FROM tour_bookings WHERE id = ?')
      .get(Number(result.lastInsertRowid));
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

tourRouter.get('/:slug', (req, res, next) => {
  try {
    const db = getDb();
    const row = db
      .prepare('SELECT * FROM tours WHERE slug = ?')
      .get(req.params.slug) as unknown as RawTourRow | undefined;

    if (!row) {
      throw new AppError(404, 'Không tìm thấy thông tin tour.');
    }
    res.json(mapTourRow(row));
  } catch (err) {
    next(err);
  }
});
