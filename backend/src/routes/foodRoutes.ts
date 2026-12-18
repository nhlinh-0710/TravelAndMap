import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/connection.js';
import { AppError } from '../middleware/errorHandler.js';
import { normalizeVi } from '../utils/text.js';

export const foodRouter = Router();

foodRouter.get('/spots', (req, res, next) => {
  try {
    const weather = String(req.query.weather || '').trim();
    const category = String(req.query.category || '').trim();
    const district = String(req.query.district || '').trim();
    const q = String(req.query.q || '').trim().toLowerCase();
    const nearbyAddress = String(req.query.nearbyAddress || '').trim();

    const conditions: string[] = ['1=1'];
    const params: (string | number)[] = [];

    if (weather && weather !== 'ALL') {
      conditions.push('weather_suitability = ?');
      params.push(weather);
    }
    if (category && category !== 'ALL') {
      conditions.push('LOWER(category) = LOWER(?)');
      params.push(category);
    }
    if (district && district !== 'ALL') {
      conditions.push('LOWER(district) = LOWER(?)');
      params.push(district);
    }
    if (q) {
      conditions.push('(norm_vi(name) LIKE ? OR norm_vi(address) LIKE ? OR norm_vi(description) LIKE ?)');
      const wildcard = `%${normalizeVi(q)}%`;
      params.push(wildcard, wildcard, wildcard);
    }

    // Preserve and enhance the street-number + street-name nearby logic from Food.Giaodien
    if (nearbyAddress) {
      const matchNum = nearbyAddress.match(/^\d+/);
      if (matchNum) {
        const streetNumber = Number(matchNum[0]);
        conditions.push('ABS(street_number - ?) <= 45');
        params.push(streetNumber);
      } else {
        conditions.push('norm_vi(address) LIKE ?');
        params.push(`%${normalizeVi(nearbyAddress)}%`);
      }
    }

    const db = getDb();
    const spots = db
      .prepare(`SELECT * FROM food_spots WHERE ${conditions.join(' AND ')} ORDER BY rating DESC, id ASC`)
      .all(...params) as Array<Record<string, unknown>>;

    const getReviews = db.prepare('SELECT * FROM food_reviews WHERE food_id = ? ORDER BY id DESC');
    const enriched = spots.map((s) => ({
      ...s,
      reviews: getReviews.all(Number(s.id)),
    }));

    res.json(enriched);
  } catch (err) {
    next(err);
  }
});

foodRouter.get('/vouchers', (_req, res, next) => {
  try {
    const db = getDb();
    const rows = db.prepare('SELECT * FROM food_vouchers ORDER BY discount_percent DESC').all();
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

foodRouter.post('/spots/:id/reviews', (req, res, next) => {
  try {
    const reviewSchema = z.object({
      author_name: z.string().trim().min(2),
      rating: z.number().int().min(1).max(5),
      comment: z.string().trim().min(2),
    });
    const data = reviewSchema.parse(req.body);
    const foodId = Number(req.params.id);
    const db = getDb();

    const spot = db.prepare('SELECT id FROM food_spots WHERE id = ?').get(foodId);
    if (!spot) {
      throw new AppError(404, 'Không tìm thấy quán ăn.');
    }

    const insertRes = db
      .prepare('INSERT INTO food_reviews (food_id, author_name, rating, comment) VALUES (?, ?, ?, ?)')
      .run(foodId, data.author_name, data.rating, data.comment);

    // Recalculate average rating cleanly
    const avgRow = db
      .prepare('SELECT ROUND(AVG(rating), 1) as avg_rating FROM food_reviews WHERE food_id = ?')
      .get(foodId) as { avg_rating: number };
    if (avgRow?.avg_rating) {
      db.prepare('UPDATE food_spots SET rating = ? WHERE id = ?').run(avgRow.avg_rating, foodId);
    }

    const created = db
      .prepare('SELECT * FROM food_reviews WHERE id = ?')
      .get(Number(insertRes.lastInsertRowid));
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

const orderSchema = z.object({
  customer_name: z.string().trim().min(2, 'Vui lòng nhập tên người đặt'),
  items: z
    .array(
      z.object({
        food_id: z.number().int().positive(),
        quantity: z.number().int().min(1).max(50),
      })
    )
    .min(1, 'Giỏ hàng đang trống'),
  voucher_code: z.string().trim().optional().default(''),
});

foodRouter.post('/orders', (req, res, next) => {
  try {
    const data = orderSchema.parse(req.body);
    const db = getDb();

    let subtotal = 0;
    const resolvedItems: Array<{ food_id: number; name: string; category: string; price_vnd: number; quantity: number }> = [];

    const findFood = db.prepare('SELECT id, name, category, price_vnd FROM food_spots WHERE id = ?');
    for (const item of data.items) {
      const food = findFood.get(item.food_id) as
        | { id: number; name: string; category: string; price_vnd: number }
        | undefined;
      if (!food) {
        throw new AppError(400, `Món ăn #${item.food_id} không tồn tại.`);
      }
      subtotal += food.price_vnd * item.quantity;
      resolvedItems.push({
        food_id: food.id,
        name: food.name,
        category: food.category,
        price_vnd: food.price_vnd,
        quantity: item.quantity,
      });
    }

    let discountVnd = 0;
    let appliedVoucher = '';

    if (data.voucher_code) {
      const voucher = db
        .prepare('SELECT * FROM food_vouchers WHERE UPPER(code) = UPPER(?)')
        .get(data.voucher_code) as
        | {
            code: string;
            discount_percent: number;
            max_discount_vnd: number;
            applicable_category: string;
          }
        | undefined;

      if (!voucher) {
        throw new AppError(400, 'Mã voucher không tồn tại.');
      }

      const eligibleAmount =
        voucher.applicable_category === 'ALL'
          ? subtotal
          : resolvedItems
              .filter((it) => it.category.toLowerCase() === voucher.applicable_category.toLowerCase())
              .reduce((acc, it) => acc + it.price_vnd * it.quantity, 0);

      if (eligibleAmount > 0) {
        discountVnd = Math.min(
          Math.round((eligibleAmount * voucher.discount_percent) / 100),
          voucher.max_discount_vnd
        );
        appliedVoucher = voucher.code;
      }
    }

    const totalVnd = Math.max(0, subtotal - discountVnd);

    const insertRes = db
      .prepare(`
        INSERT INTO food_orders (customer_name, items_json, voucher_code, discount_vnd, total_vnd)
        VALUES (?, ?, ?, ?, ?)
      `)
      .run(data.customer_name, JSON.stringify(resolvedItems), appliedVoucher, discountVnd, totalVnd);

    const created = db
      .prepare('SELECT * FROM food_orders WHERE id = ?')
      .get(Number(insertRes.lastInsertRowid)) as Record<string, unknown>;

    res.status(201).json({
      ...created,
      items: resolvedItems,
      subtotal_vnd: subtotal,
    });
  } catch (err) {
    next(err);
  }
});

foodRouter.get('/orders', (_req, res, next) => {
  try {
    const db = getDb();
    const rows = db.prepare('SELECT * FROM food_orders ORDER BY id DESC LIMIT 15').all() as Array<
      Record<string, unknown>
    >;
    res.json(
      rows.map((r) => ({
        ...r,
        items: JSON.parse(String(r.items_json)),
      }))
    );
  } catch (err) {
    next(err);
  }
});
