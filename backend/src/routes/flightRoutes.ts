import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/connection.js';

export const flightRouter = Router();

interface FlightRow {
  id: number;
  flight_code: string;
  from_city: string;
  to_city: string;
  airline: string;
  departure_date: string;
  departure_time: string;
  arrival_time: string;
  seat_class: string;
  price_vnd: number;
}

flightRouter.get('/routes', (_req, res, next) => {
  try {
    const db = getDb();
    const fromCities = (
      db.prepare('SELECT DISTINCT from_city FROM flights ORDER BY from_city').all() as { from_city: string }[]
    ).map((r) => r.from_city);
    const toCities = (
      db.prepare('SELECT DISTINCT to_city FROM flights ORDER BY to_city').all() as { to_city: string }[]
    ).map((r) => r.to_city);
    res.json({ fromCities, toCities });
  } catch (err) {
    next(err);
  }
});

const flightSearchSchema = z.object({
  fromCity: z.string().trim().optional().default(''),
  toCity: z.string().trim().optional().default(''),
  departureDate: z.string().trim().optional().default(''),
  seatClass: z.string().trim().optional().default('ALL'),
  tickets: z.number().int().min(1).max(20).optional().default(1),
});

flightRouter.post('/search', (req, res, next) => {
  try {
    const query = flightSearchSchema.parse(req.body);
    const db = getDb();

    const conditions: string[] = ['1=1'];
    const params: (string | number)[] = [];

    if (query.fromCity && query.fromCity !== 'ALL') {
      conditions.push('LOWER(from_city) LIKE LOWER(?)');
      params.push(`%${query.fromCity}%`);
    }
    if (query.toCity && query.toCity !== 'ALL') {
      conditions.push('LOWER(to_city) LIKE LOWER(?)');
      params.push(`%${query.toCity}%`);
    }
    if (query.departureDate) {
      conditions.push('departure_date = ?');
      params.push(query.departureDate);
    }
    if (query.seatClass && query.seatClass !== 'ALL') {
      conditions.push('LOWER(seat_class) = LOWER(?)');
      params.push(query.seatClass);
    }

    const rows = db
      .prepare(`SELECT * FROM flights WHERE ${conditions.join(' AND ')} ORDER BY price_vnd ASC`)
      .all(...params) as unknown as FlightRow[];

    const enriched = rows.map((f) => ({
      ...f,
      tickets: query.tickets,
      total_price_vnd: f.price_vnd * query.tickets,
    }));

    let comparison = null;
    if (enriched.length > 0) {
      const cheapest = enriched[0];
      const mostExpensive = enriched[enriched.length - 1];
      const avg = Math.round(
        enriched.reduce((acc, item) => acc + item.total_price_vnd, 0) / enriched.length
      );
      comparison = {
        cheapest,
        mostExpensive,
        priceDifferenceVnd: mostExpensive.total_price_vnd - cheapest.total_price_vnd,
        averageTotalVnd: avg,
      };
    }

    // Record search history
    const querySummary = `${query.fromCity || 'Mọi điểm đi'} → ${query.toCity || 'Mọi điểm đến'} (${
      query.seatClass === 'ALL' ? 'Mọi hạng ghế' : query.seatClass
    }, ${query.tickets} vé)`;
    const resultSummary =
      enriched.length > 0
        ? `Tìm thấy ${enriched.length} chuyến bay. Rẻ nhất: ${enriched[0].airline} (${enriched[0].flight_code}) - ${enriched[0].total_price_vnd.toLocaleString('vi-VN')} ₫`
        : 'Không tìm thấy chuyến bay phù hợp';

    db.prepare(`
      INSERT INTO flight_search_history (search_type, query_summary, result_summary)
      VALUES ('Flight Search', ?, ?)
    `).run(querySummary, resultSummary);

    res.json({
      flights: enriched,
      comparison,
    });
  } catch (err) {
    next(err);
  }
});

flightRouter.get('/history', (_req, res, next) => {
  try {
    const db = getDb();
    const rows = db.prepare('SELECT * FROM flight_search_history ORDER BY id DESC LIMIT 25').all();
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

flightRouter.delete('/history', (_req, res, next) => {
  try {
    const db = getDb();
    db.prepare('DELETE FROM flight_search_history').run();
    res.json({ cleared: true });
  } catch (err) {
    next(err);
  }
});
