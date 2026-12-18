import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/connection.js';
import { AppError } from '../middleware/errorHandler.js';
import { convertCurrency, USD_RATES } from '../services/costCalculatorService.js';

export const currencyRouter = Router();

currencyRouter.get('/rates', (_req, res) => {
  res.json(USD_RATES);
});

currencyRouter.get('/history', (_req, res, next) => {
  try {
    const db = getDb();
    const rows = db.prepare('SELECT * FROM currency_conversions ORDER BY id DESC LIMIT 12').all();
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

const convertSchema = z.object({
  amount: z.number().positive('Số tiền cần quy đổi phải lớn hơn 0'),
  fromCurrency: z.string().trim().toUpperCase(),
  toCurrency: z.string().trim().toUpperCase(),
});

currencyRouter.post('/convert', (req, res, next) => {
  try {
    const { amount, fromCurrency, toCurrency } = convertSchema.parse(req.body);
    if (fromCurrency === toCurrency) {
      throw new AppError(400, 'Vui lòng chọn hai loại tiền tệ khác nhau để quy đổi.');
    }

    const { result, rate } = convertCurrency(amount, fromCurrency, toCurrency);
    const db = getDb();
    const insertRes = db
      .prepare(`
        INSERT INTO currency_conversions (amount, from_currency, to_currency, rate, result)
        VALUES (?, ?, ?, ?, ?)
      `)
      .run(amount, fromCurrency, toCurrency, rate, result);

    const created = db
      .prepare('SELECT * FROM currency_conversions WHERE id = ?')
      .get(Number(insertRes.lastInsertRowid));

    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});
