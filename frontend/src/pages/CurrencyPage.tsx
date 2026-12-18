import React, { useEffect, useState } from 'react';
import { ArrowLeftRight, Coins, History } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { CurrencyConversionItem } from '../types';

type RateMap = Record<string, { rate: number; name: string; symbol: string }>;

export function CurrencyPage() {
  const { showToast } = useAuth();
  const [rates, setRates] = useState<RateMap>({
    USD: { rate: 1, name: 'Đô la Mỹ', symbol: '$' },
    VND: { rate: 25400, name: 'Việt Nam Đồng', symbol: '₫' },
    EUR: { rate: 0.92, name: 'Euro Châu Âu', symbol: '€' },
    JPY: { rate: 154.5, name: 'Yên Nhật', symbol: '¥' },
    THB: { rate: 34.2, name: 'Baht Thái', symbol: '฿' },
    SGD: { rate: 1.34, name: 'Đô la Singapore', symbol: 'S$' },
    KRW: { rate: 1385, name: 'Won Hàn Quốc', symbol: '₩' },
  });

  const [amount, setAmount] = useState(100);
  const [fromCurrency, setFromCurrency] = useState('USD');
  const [toCurrency, setToCurrency] = useState('VND');
  const [latestResult, setLatestResult] = useState<CurrencyConversionItem | null>(null);
  const [history, setHistory] = useState<CurrencyConversionItem[]>([]);

  useEffect(() => {
    apiFetch<RateMap>('/currency/rates').then(setRates).catch(() => {});
    apiFetch<CurrencyConversionItem[]>('/currency/history')
      .then((rows) => {
        setHistory(rows);
        if (rows[0]) setLatestResult(rows[0]);
      })
      .catch(() => {});
  }, []);

  const handleConvert = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const saved = await apiFetch<CurrencyConversionItem>('/currency/convert', {
        method: 'POST',
        body: JSON.stringify({ amount, fromCurrency, toCurrency }),
      });
      setLatestResult(saved);
      setHistory((prev) => [saved, ...prev.slice(0, 11)]);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi quy đổi ngoại tệ', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Chuyển đổi Ngoại tệ Du lịch</h1>
        <p className="text-xs sm:text-sm text-slate-500">
          Quy đổi nhanh 7 đồng tiền phổ biến cho khách du lịch quốc tế và lưu lịch sử giao dịch vào cùng CSDL SQLite
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleConvert}
          className="lg:col-span-6 rounded-3xl bg-white border border-slate-200/80 p-6 space-y-5 shadow-xs"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Số tiền cần quy đổi</label>
            <input
              type="number"
              min="0.01"
              step="any"
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-lg font-extrabold text-slate-900 focus:border-teal-500 focus:outline-none"
              required
            />
          </div>

          <div className="grid grid-cols-11 gap-2 items-end">
            <div className="col-span-5">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Từ tiền tệ</label>
              <select
                value={fromCurrency}
                onChange={(e) => setFromCurrency(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-bold"
              >
                {Object.entries(rates).map(([code, info]) => (
                  <option key={code} value={code}>
                    {code} — {info.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-span-1 flex justify-center">
              <button
                type="button"
                onClick={() => {
                  setFromCurrency(toCurrency);
                  setToCurrency(fromCurrency);
                }}
                className="rounded-xl border border-slate-200 p-2.5 text-slate-600 hover:bg-slate-100"
              >
                <ArrowLeftRight className="w-4 h-4" />
              </button>
            </div>

            <div className="col-span-5">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Sang tiền tệ</label>
              <select
                value={toCurrency}
                onChange={(e) => setToCurrency(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-bold"
              >
                {Object.entries(rates).map(([code, info]) => (
                  <option key={code} value={code}>
                    {code} — {info.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-teal-600 py-3 text-sm font-bold text-white hover:bg-teal-700 transition flex items-center justify-center gap-2"
          >
            <Coins className="w-4 h-4" /> Quy đổi &amp; Lưu Lịch sử
          </button>

          {latestResult && (
            <div className="rounded-2xl bg-slate-900 text-white p-5 space-y-1">
              <div className="text-xs text-teal-400 font-semibold">Kết quả quy đổi</div>
              <div className="text-2xl font-extrabold">
                {latestResult.amount.toLocaleString('vi-VN')} {latestResult.from_currency} ={' '}
                <span className="text-teal-400">
                  {latestResult.result.toLocaleString('vi-VN')} {latestResult.to_currency}
                </span>
              </div>
              <div className="text-[11px] text-slate-400">
                Tỷ giá tham chiếu: 1 {latestResult.from_currency} = {latestResult.rate} {latestResult.to_currency}
              </div>
            </div>
          )}
        </form>

        {/* Reference Rates & History */}
        <div className="lg:col-span-6 space-y-5">
          <div className="rounded-3xl bg-white border border-slate-200/80 p-5 space-y-3">
            <h2 className="font-bold text-sm text-slate-900">Bảng Tỷ giá Tham chiếu (Gốc 1 USD)</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {Object.entries(rates).map(([code, info]) => (
                <div key={code} className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                  <div className="text-xs font-extrabold text-teal-700">
                    {code} ({info.symbol})
                  </div>
                  <div className="text-sm font-bold text-slate-900 mt-0.5">
                    {info.rate.toLocaleString('vi-VN')}
                  </div>
                  <div className="text-[11px] text-slate-500">{info.name}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl bg-white border border-slate-200/80 p-5 space-y-3">
            <h2 className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
              <History className="w-4 h-4 text-teal-600" /> Lịch sử Quy đổi Gần đây
            </h2>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {history.map((h) => (
                <div
                  key={h.id}
                  className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs flex items-center justify-between"
                >
                  <span className="font-semibold text-slate-800">
                    {h.amount.toLocaleString('vi-VN')} {h.from_currency} →{' '}
                    <strong className="text-teal-700">
                      {h.result.toLocaleString('vi-VN')} {h.to_currency}
                    </strong>
                  </span>
                  <span className="text-[10px] text-slate-400">{h.created_at}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
