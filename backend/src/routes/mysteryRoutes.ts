import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/connection.js';
import { AppError } from '../middleware/errorHandler.js';

export const mysteryRouter = Router();

interface MysteryRow {
  id: number;
  name: string;
  country: string;
  description: string;
  weather: string;
  estimated_cost_vnd: number;
  hobbies: string;
  teaser_hint: string;
  image_url: string;
  lat: number;
  lng: number;
}

const discoverSchema = z.object({
  departureDate: z.string().min(4, 'Vui lòng chọn ngày khởi hành'),
  returnDate: z.string().min(4, 'Vui lòng chọn ngày kết thúc'),
  budgetTier: z.enum(['under_3m', 'under_5m', '5m_to_10m', 'over_10m']).default('5m_to_10m'),
  hobbies: z.array(z.string()).default([]),
  mode: z.enum(['surprise', 'preview']).default('surprise'),
});

const BUDGET_LIMITS: Record<string, number> = {
  under_3m: 3000000,
  under_5m: 5000000,
  '5m_to_10m': 10000000,
  over_10m: 100000000,
};

mysteryRouter.post('/discover', (req, res, next) => {
  try {
    const input = discoverSchema.parse(req.body);
    if (new Date(input.returnDate) < new Date(input.departureDate)) {
      throw new AppError(400, 'Ngày về phải bằng hoặc sau ngày khởi hành!');
    }

    const maxBudget = BUDGET_LIMITS[input.budgetTier] ?? 10000000;
    const db = getDb();

    const candidates = db
      .prepare('SELECT * FROM mystery_destinations WHERE estimated_cost_vnd <= ? ORDER BY estimated_cost_vnd ASC')
      .all(maxBudget) as unknown as MysteryRow[];

    const filtered =
      input.hobbies.length === 0
        ? candidates
        : candidates.filter((c) => {
            const tags = c.hobbies.toLowerCase();
            return input.hobbies.some((h) => tags.includes(h.toLowerCase()));
          });

    if (filtered.length === 0) {
      res.json({ mode: input.mode, matches: [], picked: null });
      return;
    }

    if (input.mode === 'surprise') {
      const randomPick = filtered[Math.floor(Math.random() * filtered.length)];
      res.json({
        mode: 'surprise',
        picked: {
          id: randomPick.id,
          teaser_hint: randomPick.teaser_hint,
          weather: randomPick.weather,
          hobbies: randomPick.hobbies.split(','),
          // Included for optional interactive "Unseal Mystery Envelope" action on frontend
          reveal: randomPick,
        },
        totalCandidates: filtered.length,
      });
      return;
    }

    res.json({
      mode: 'preview',
      matches: filtered,
      picked: null,
    });
  } catch (err) {
    next(err);
  }
});
