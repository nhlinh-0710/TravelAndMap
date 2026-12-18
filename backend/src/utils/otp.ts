import crypto from 'node:crypto';
import { env } from '../config/env.js';

export function generateOTP(length = 6): string {
  const max = Math.pow(10, length);
  const num = crypto.randomInt(0, max);
  return num.toString().padStart(length, '0');
}

export async function sendTelegramOTP(phoneNumber: string, otp: string): Promise<{ deliveredViaTelegram: boolean }> {
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) {
    return { deliveredViaTelegram: false };
  }

  try {
    const message = `[Travel & Map] Mã OTP đăng nhập cho ${phoneNumber}: ${otp}`;
    const url = `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage?chat_id=${encodeURIComponent(
      env.TELEGRAM_CHAT_ID
    )}&text=${encodeURIComponent(message)}`;
    const response = await fetch(url);
    return { deliveredViaTelegram: response.ok };
  } catch {
    return { deliveredViaTelegram: false };
  }
}
