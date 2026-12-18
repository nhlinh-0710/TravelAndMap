import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/connection.js';
import { AppError } from '../middleware/errorHandler.js';

export const communityRouter = Router();

communityRouter.get('/posts', (_req, res, next) => {
  try {
    const db = getDb();
    const posts = db.prepare('SELECT * FROM community_posts ORDER BY id DESC').all() as Array<Record<string, unknown>>;
    const getComments = db.prepare('SELECT * FROM community_comments WHERE post_id = ? ORDER BY id ASC');

    const enriched = posts.map((p) => ({
      ...p,
      comments: getComments.all(Number(p.id)),
    }));
    res.json(enriched);
  } catch (err) {
    next(err);
  }
});

const postSchema = z.object({
  author_name: z.string().trim().min(2, 'Vui lòng nhập tên tác giả'),
  author_email: z.string().trim().email('Email không hợp lệ'),
  title: z.string().trim().min(4, 'Tiêu đề cần ít nhất 4 ký tự'),
  location: z.string().trim().min(2, 'Vui lòng nhập địa điểm'),
  category: z.enum(['Culture', 'Food', 'Nature', 'Adventure']).default('Culture'),
  content: z.string().trim().min(10, 'Nội dung bài chia sẻ cần ít nhất 10 ký tự'),
  image_url: z
    .string()
    .trim()
    .optional()
    .default('https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=900&q=80'),
});

communityRouter.post('/posts', (req, res, next) => {
  try {
    const data = postSchema.parse(req.body);
    const imageUrl =
      data.image_url || 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=900&q=80';
    const db = getDb();

    const result = db
      .prepare(`
        INSERT INTO community_posts (author_name, author_email, title, location, category, content, image_url)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        data.author_name,
        data.author_email,
        data.title,
        data.location,
        data.category,
        data.content,
        imageUrl
      );

    const postId = Number(result.lastInsertRowid);
    const created = db.prepare('SELECT * FROM community_posts WHERE id = ?').get(postId) as Record<string, unknown>;
    res.status(201).json({ ...created, comments: [] });
  } catch (err) {
    next(err);
  }
});

communityRouter.put('/posts/:id', (req, res, next) => {
  try {
    const updateSchema = z.object({
      title: z.string().trim().min(4),
      location: z.string().trim().min(2),
      category: z.enum(['Culture', 'Food', 'Nature', 'Adventure']),
      content: z.string().trim().min(10),
    });
    const data = updateSchema.parse(req.body);
    const db = getDb();
    const postId = Number(req.params.id);

    const resUpdate = db
      .prepare(`
        UPDATE community_posts
        SET title = ?, location = ?, category = ?, content = ?
        WHERE id = ?
      `)
      .run(data.title, data.location, data.category, data.content, postId);

    if (resUpdate.changes === 0) {
      throw new AppError(404, 'Không tìm thấy bài viết.');
    }

    const updated = db.prepare('SELECT * FROM community_posts WHERE id = ?').get(postId) as Record<string, unknown>;
    const comments = db.prepare('SELECT * FROM community_comments WHERE post_id = ? ORDER BY id ASC').all(postId);
    res.json({ ...updated, comments });
  } catch (err) {
    next(err);
  }
});

communityRouter.delete('/posts/:id', (req, res, next) => {
  try {
    const db = getDb();
    db.prepare('DELETE FROM community_posts WHERE id = ?').run(Number(req.params.id));
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

communityRouter.post('/posts/:id/like', (req, res, next) => {
  try {
    const db = getDb();
    const postId = Number(req.params.id);
    db.prepare('UPDATE community_posts SET likes_count = likes_count + 1 WHERE id = ?').run(postId);
    const updated = db.prepare('SELECT id, likes_count FROM community_posts WHERE id = ?').get(postId);
    if (!updated) {
      throw new AppError(404, 'Không tìm thấy bài viết.');
    }
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

communityRouter.post('/posts/:id/comments', (req, res, next) => {
  try {
    const commentSchema = z.object({
      author_name: z.string().trim().min(2, 'Vui lòng nhập tên'),
      content: z.string().trim().min(1, 'Vui lòng nhập bình luận'),
    });
    const data = commentSchema.parse(req.body);
    const postId = Number(req.params.id);
    const db = getDb();

    const exists = db.prepare('SELECT id FROM community_posts WHERE id = ?').get(postId);
    if (!exists) {
      throw new AppError(404, 'Không tìm thấy bài viết.');
    }

    const result = db
      .prepare('INSERT INTO community_comments (post_id, author_name, content) VALUES (?, ?, ?)')
      .run(postId, data.author_name, data.content);

    const created = db
      .prepare('SELECT * FROM community_comments WHERE id = ?')
      .get(Number(result.lastInsertRowid));
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});
