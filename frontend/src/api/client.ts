const BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

export async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {}),
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.details || data.error || `Lỗi kết nối máy chủ (${res.status})`);
  }
  return data as T;
}

export function formatVnd(amount: number): string {
  if (!amount || amount <= 0) return 'Miễn phí';
  return `${Math.round(amount).toLocaleString('vi-VN')} ₫`;
}
