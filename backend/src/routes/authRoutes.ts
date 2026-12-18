import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/connection.js';
import { AppError } from '../middleware/errorHandler.js';
import { generateOTP, sendTelegramOTP } from '../utils/otp.js';

export const authRouter = Router();

const requestOtpSchema = z.object({
  countryCode: z.string().default('+84'),
  phoneNumber: z.string().trim().min(8, 'Số điện thoại phải có ít nhất 8 chữ số'),
});

const verifyOtpSchema = z.object({
  phoneNumber: z.string().trim().min(8),
  otp: z.string().trim().length(6, 'Mã OTP gồm đúng 6 chữ số'),
});

const registerSchema = z.object({
  phoneNumber: z.string().trim().min(8),
  name: z.string().trim().min(2, 'Vui lòng nhập họ tên'),
  email: z.string().trim().email('Email không hợp lệ'),
  address: z.string().trim().min(2, 'Vui lòng nhập tỉnh/thành phố'),
  age: z.number().int().min(14).max(100).optional().default(20),
  gender: z.enum(['Male', 'Female']).optional().default('Male'),
  hobbies: z.string().optional().default('Du lịch, Ẩm thực, Nhiếp ảnh'),
  bio: z.string().optional().default('Yêu thích khám phá những vùng đất mới.'),
});

authRouter.post('/request-otp', async (req, res, next) => {
  try {
    const { phoneNumber } = requestOtpSchema.parse(req.body);
    const normalizedPhone = phoneNumber.replace(/\s+/g, '');
    const otp = generateOTP(6);
    const expiresAt = Date.now() + 5 * 60 * 1000;

    const db = getDb();
    db.prepare(`
      INSERT INTO otp_codes (phone_number, otp_code, expires_at)
      VALUES (?, ?, ?)
      ON CONFLICT(phone_number) DO UPDATE SET otp_code = excluded.otp_code, expires_at = excluded.expires_at
    `).run(normalizedPhone, otp, expiresAt);

    const delivery = await sendTelegramOTP(normalizedPhone, otp);

    res.json({
      message: delivery.deliveredViaTelegram
        ? 'Đã gửi mã OTP qua Telegram thành công!'
        : 'Đã tạo mã OTP xác thực (Chế độ Demo Local).',
      phoneNumber: normalizedPhone,
      deliveredViaTelegram: delivery.deliveredViaTelegram,
      // Provide preview code when Telegram env credentials are not configured
      devOtpPreview: delivery.deliveredViaTelegram ? undefined : otp,
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/verify-otp', (req, res, next) => {
  try {
    const { phoneNumber, otp } = verifyOtpSchema.parse(req.body);
    const normalizedPhone = phoneNumber.replace(/\s+/g, '');
    const db = getDb();

    const record = db
      .prepare('SELECT otp_code, expires_at FROM otp_codes WHERE phone_number = ?')
      .get(normalizedPhone) as { otp_code: string; expires_at: number } | undefined;

    if (!record) {
      throw new AppError(400, 'Không tìm thấy yêu cầu OTP cho số điện thoại này.');
    }
    if (Date.now() > record.expires_at) {
      throw new AppError(400, 'Mã OTP đã hết hạn, vui lòng yêu cầu mã mới.');
    }
    if (record.otp_code !== otp) {
      throw new AppError(400, 'Mã OTP không chính xác.');
    }

    db.prepare('DELETE FROM otp_codes WHERE phone_number = ?').run(normalizedPhone);

    const existingUser = db
      .prepare('SELECT * FROM users WHERE phone_number = ?')
      .get(normalizedPhone);

    if (existingUser) {
      res.json({
        status: 'authenticated',
        user: existingUser,
      });
      return;
    }

    res.json({
      status: 'needs_registration',
      phoneNumber: normalizedPhone,
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/register', (req, res, next) => {
  try {
    const payload = registerSchema.parse(req.body);
    const normalizedPhone = payload.phoneNumber.replace(/\s+/g, '');
    const db = getDb();

    db.prepare(`
      INSERT INTO users (phone_number, name, email, address, age, gender, hobbies, bio)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(phone_number) DO UPDATE SET
        name = excluded.name,
        email = excluded.email,
        address = excluded.address,
        age = excluded.age,
        gender = excluded.gender,
        hobbies = excluded.hobbies,
        bio = excluded.bio
    `).run(
      normalizedPhone,
      payload.name,
      payload.email,
      payload.address,
      payload.age,
      payload.gender,
      payload.hobbies,
      payload.bio
    );

    const user = db.prepare('SELECT * FROM users WHERE phone_number = ?').get(normalizedPhone);
    res.status(201).json({ status: 'authenticated', user });
  } catch (err) {
    next(err);
  }
});

authRouter.get('/profile/:phone', (req, res, next) => {
  try {
    const db = getDb();
    const user = db.prepare('SELECT * FROM users WHERE phone_number = ?').get(req.params.phone);
    if (!user) {
      throw new AppError(404, 'Không tìm thấy hồ sơ người dùng.');
    }
    res.json(user);
  } catch (err) {
    next(err);
  }
});

authRouter.put('/profile/:phone', (req, res, next) => {
  try {
    const updateSchema = z.object({
      name: z.string().trim().min(2),
      email: z.string().trim().email().or(z.literal('')),
      address: z.string().trim().min(2),
      age: z.number().int().min(14).max(100),
      gender: z.enum(['Male', 'Female']),
      hobbies: z.string().trim(),
      bio: z.string().trim(),
    });
    const data = updateSchema.parse(req.body);
    const db = getDb();

    const result = db
      .prepare(`
        UPDATE users
        SET name = ?, email = ?, address = ?, age = ?, gender = ?, hobbies = ?, bio = ?
        WHERE phone_number = ?
      `)
      .run(data.name, data.email, data.address, data.age, data.gender, data.hobbies, data.bio, req.params.phone);

    if (result.changes === 0) {
      throw new AppError(404, 'Không tìm thấy người dùng để cập nhật.');
    }

    const updated = db.prepare('SELECT * FROM users WHERE phone_number = ?').get(req.params.phone);
    res.json(updated);
  } catch (err) {
    next(err);
  }
});
