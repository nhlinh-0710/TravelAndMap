import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/connection.js';
import { AppError } from '../middleware/errorHandler.js';
import { normalizeVi } from '../utils/text.js';

export const companionRouter = Router();

/**
 * Dynamic filter endpoint that cleanly replaces ALL 28 hardcoded JFrames
 * in legacy package `findcompanios` (`AddressnguoithichbanDaNang`, `AgenguoithichbanDaNang42TUOI`, etc.)
 */
companionRouter.get('/', (req, res, next) => {
  try {
    const status = String(req.query.status || '').trim();
    const city = String(req.query.city || '').trim();
    const gender = String(req.query.gender || '').trim();
    const ageRange = String(req.query.ageRange || '').trim();
    const q = String(req.query.q || '').trim().toLowerCase();

    const conditions: string[] = ['1=1'];
    const params: (string | number)[] = [];

    if (status && status !== 'ALL') {
      conditions.push('relationship_status = ?');
      params.push(status);
    }

    if (city && city !== 'ALL') {
      if (city === 'OTHER') {
        conditions.push("city NOT IN ('Đà Nẵng', 'Hà Nội', 'TP. Hồ Chí Minh')");
      } else {
        conditions.push('LOWER(city) = LOWER(?)');
        params.push(city);
      }
    }

    if (gender && gender !== 'ALL') {
      conditions.push('LOWER(gender) = LOWER(?)');
      params.push(gender);
    }

    if (ageRange && ageRange !== 'ALL') {
      if (ageRange === '18-25') {
        conditions.push('age BETWEEN 18 AND 25');
      } else if (ageRange === '26-30') {
        conditions.push('age BETWEEN 26 AND 30');
      } else if (ageRange === '30+') {
        conditions.push('age > 30');
      }
    }

    if (q) {
      conditions.push('(norm_vi(name) LIKE ? OR norm_vi(hobbies) LIKE ? OR norm_vi(bio) LIKE ? OR norm_vi(next_destination) LIKE ?)');
      const wildcard = `%${normalizeVi(q)}%`;
      params.push(wildcard, wildcard, wildcard, wildcard);
    }

    const db = getDb();
    const rows = db
      .prepare(`SELECT * FROM companions WHERE ${conditions.join(' AND ')} ORDER BY id ASC`)
      .all(...params) as Array<Record<string, unknown>>;

    const getLastMsg = db.prepare(
      'SELECT content, sender, created_at FROM companion_messages WHERE companion_id = ? ORDER BY id DESC LIMIT 1'
    );

    const enriched = rows.map((r) => ({
      ...r,
      lastMessage: getLastMsg.get(Number(r.id)) ?? null,
    }));

    res.json(enriched);
  } catch (err) {
    next(err);
  }
});

companionRouter.post('/:id/connect', (req, res, next) => {
  try {
    const compId = Number(req.params.id);
    const db = getDb();

    const companion = db.prepare('SELECT * FROM companions WHERE id = ?').get(compId) as
      | { id: number; name: string; next_destination: string; relationship_status: string }
      | undefined;

    if (!companion) {
      throw new AppError(404, 'Không tìm thấy hồ sơ bạn đồng hành.');
    }

    db.prepare("UPDATE companions SET relationship_status = 'friend' WHERE id = ?").run(compId);

    const existingMsgCount = (
      db.prepare('SELECT COUNT(*) as cnt FROM companion_messages WHERE companion_id = ?').get(compId) as {
        cnt: number;
      }
    ).cnt;

    if (existingMsgCount === 0) {
      db.prepare('INSERT INTO companion_messages (companion_id, sender, content) VALUES (?, ?, ?)').run(
        compId,
        'them',
        `Chào cậu! Rất vui được kết nối đồng hành${
          companion.next_destination ? ` cho chuyến đi ${companion.next_destination}` : ''
        } sắp tới!`
      );
    }

    const updated = db.prepare('SELECT * FROM companions WHERE id = ?').get(compId);
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

companionRouter.get('/:id/messages', (req, res, next) => {
  try {
    const compId = Number(req.params.id);
    const db = getDb();
    const messages = db
      .prepare('SELECT * FROM companion_messages WHERE companion_id = ? ORDER BY id ASC')
      .all(compId);
    res.json(messages);
  } catch (err) {
    next(err);
  }
});

companionRouter.post('/:id/messages', (req, res, next) => {
  try {
    const msgSchema = z.object({
      content: z.string().trim().min(1, 'Tin nhắn không được để trống'),
    });
    const { content } = msgSchema.parse(req.body);
    const compId = Number(req.params.id);
    const db = getDb();

    const companion = db.prepare('SELECT id, name FROM companions WHERE id = ?').get(compId);
    if (!companion) {
      throw new AppError(404, 'Không tìm thấy người nhận.');
    }

    const resInsert = db
      .prepare("INSERT INTO companion_messages (companion_id, sender, content) VALUES (?, 'me', ?)")
      .run(compId, content);

    const created = db
      .prepare('SELECT * FROM companion_messages WHERE id = ?')
      .get(Number(resInsert.lastInsertRowid));
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});
