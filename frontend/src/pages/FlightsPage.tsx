import React, { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  History,
  Plane,
  PlaneLanding,
  PlaneTakeoff,
  Search,
  Trash2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { apiFetch, formatVnd } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { FlightHistoryItem, FlightResult } from '../types';

interface FlightComparison {
  cheapest: FlightResult;
  mostExpensive: FlightResult;
  priceDifferenceVnd: number;
  averageTotalVnd: number;
}

export function FlightsPage() {
  const { showToast } = useAuth();
  const [routes, setRoutes] = useState<{ fromCities: string[]; toCities: string[] }>({
    fromCities: ['Hà Nội', 'TP. Hồ Chí Minh'],
    toCities: ['Đà Nẵng', 'Hà Nội', 'Đà Lạt', 'Phú Quốc'],
  });

  const [fromCity, setFromCity] = useState('Hà Nội');
  const [toCity, setToCity] = useState('Đà Nẵng');
  const [seatClass, setSeatClass] = useState('ALL');
  const [tickets, setTickets] = useState(1);

  const [flights, setFlights] = useState<FlightResult[]>([]);
  const [comparison, setComparison] = useState<FlightComparison | null>(null);
  const [history, setHistory] = useState<FlightHistoryItem[]>([]);
  const [loading, setLoading] = useState(false);

  const loadHistory = () => {
    apiFetch<FlightHistoryItem[]>('/flights/history').then(setHistory).catch(() => {});
  };

  const runSearch = async (from = fromCity, to = toCity, seat = seatClass, count = tickets) => {
    setLoading(true);
    try {
      const res = await apiFetch<{ flights: FlightResult[]; comparison: FlightComparison | null }>(
        '/flights/search',
        {
          method: 'POST',
          body: JSON.stringify({
            fromCity: from,
            toCity: to,
            seatClass: seat,
            tickets: count,
          }),
        }
      );
      setFlights(res.flights);
      setComparison(res.comparison);
      loadHistory();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi tra cứu chuyến bay', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    apiFetch<{ fromCities: string[]; toCities: string[] }>('/flights/routes').then(setRoutes).catch(() => {});
    runSearch('Hà Nội', 'Đà Nẵng', 'ALL', 1);
  }, []);

  const handleClearHistory = async () => {
    await apiFetch('/flights/history', { method: 'DELETE' });
    setHistory([]);
    showToast('Đã xóa toàn bộ lịch sử tra cứu chuyến bay.', 'info');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Theo dõi &amp; So sánh Giá vé Máy bay</h1>
        <p className="text-xs sm:text-sm text-slate-500">
          Tự động phân tích chuyến bay rẻ nhất, cao nhất, mức tiết kiệm chênh lệch và lưu lịch sử tra cứu
        </p>
      </div>

      {/* Search Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          runSearch();
        }}
        className="rounded-3xl bg-white border border-slate-200/80 p-5 shadow-xs grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
      >
        <div className="md:col-span-3">
          <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
            <PlaneTakeoff className="w-3.5 h-3.5 text-teal-600" /> Điểm khởi hành
          </label>
          <select
            value={fromCity}
            onChange={(e) => setFromCity(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-medium"
          >
            <option value="ALL">Tất cả sân bay đi</option>
            {routes.fromCities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-1 flex justify-center">
          <button
            type="button"
            onClick={() => {
              const prevFrom = fromCity;
              setFromCity(toCity);
              setToCity(prevFrom);
            }}
            title="Đảo chiều bay"
            className="rounded-xl border border-slate-200 p-2.5 text-slate-600 hover:bg-slate-100 transition"
          >
            <ArrowLeftRight className="w-4 h-4" />
          </button>
        </div>

        <div className="md:col-span-3">
          <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
            <PlaneLanding className="w-3.5 h-3.5 text-indigo-600" /> Điểm đến
          </label>
          <select
            value={toCity}
            onChange={(e) => setToCity(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-medium"
          >
            <option value="ALL">Tất cả sân bay đến</option>
            {routes.toCities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-slate-700 mb-1">Hạng ghế</label>
          <select
            value={seatClass}
            onChange={(e) => setSeatClass(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-medium"
          >
            <option value="ALL">Tất cả hạng ghế</option>
            <option value="Economy Class">Phổ thông (Economy)</option>
            <option value="Business Class">Thương gia (Business)</option>
            <option value="First Class">Hạng nhất (First Class)</option>
          </select>
        </div>

        <div className="md:col-span-1">
          <label className="block text-xs font-semibold text-slate-700 mb-1">Số vé</label>
          <input
            type="number"
            min={1}
            max={20}
            value={tickets}
            onChange={(e) => setTickets(Math.max(1, Number(e.target.value)))}
            className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-bold text-center"
          />
        </div>

        <div className="md:col-span-2">
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-teal-600 py-2.5 text-sm font-bold text-white hover:bg-teal-700 transition flex items-center justify-center gap-1.5"
          >
            <Search className="w-4 h-4" />
            {loading ? 'Đang tìm...' : 'Tra cứu'}
          </button>
        </div>
      </form>

      {/* Price Comparison Highlights */}
      {comparison && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700">
              <TrendingDown className="w-4 h-4" /> Lựa chọn Rẻ nhất
            </div>
            <div className="text-lg font-extrabold text-emerald-900">
              {formatVnd(comparison.cheapest.total_price_vnd)}
            </div>
            <div className="text-xs text-emerald-800">
              {comparison.cheapest.airline} ({comparison.cheapest.flight_code}) • {comparison.cheapest.departure_time}
            </div>
          </div>

          <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-rose-700">
              <TrendingUp className="w-4 h-4" /> Chuyến Cao nhất
            </div>
            <div className="text-lg font-extrabold text-rose-900">
              {formatVnd(comparison.mostExpensive.total_price_vnd)}
            </div>
            <div className="text-xs text-rose-800">
              {comparison.mostExpensive.airline} ({comparison.mostExpensive.flight_code}) •{' '}
              {comparison.mostExpensive.seat_class}
            </div>
          </div>

          <div className="rounded-2xl bg-indigo-50 border border-indigo-200 p-4 space-y-1">
            <div className="text-xs font-bold text-indigo-700">Biên độ Tiết kiệm Tối đa</div>
            <div className="text-lg font-extrabold text-indigo-900">
              {formatVnd(comparison.priceDifferenceVnd)}
            </div>
            <div className="text-xs text-indigo-800">
              Giá trung bình chặng: {formatVnd(comparison.averageTotalVnd)}
            </div>
          </div>
        </div>
      )}

      {/* Flight Results + Search History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-3">
          {flights.length === 0 ? (
            <div className="rounded-3xl bg-white border border-slate-200 p-10 text-center text-sm text-slate-500">
              Không có chuyến bay khớp bộ lọc. Hãy thử chọn "Tất cả hạng ghế" hoặc chặng Hà Nội / TP.HCM → Đà Nẵng!
            </div>
          ) : (
            flights.map((fl, idx) => (
              <div
                key={fl.id}
                className={`rounded-2xl bg-white border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition ${
                  idx === 0 ? 'border-emerald-400 ring-1 ring-emerald-400/30' : 'border-slate-200/80'
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-2xl bg-slate-100 text-slate-800 flex items-center justify-center font-extrabold text-xs">
                    {fl.flight_code}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-slate-900">{fl.airline}</span>
                      {idx === 0 && (
                        <span className="rounded-full bg-emerald-100 text-emerald-800 px-2 py-0.5 text-[10px] font-extrabold">
                          Giá tốt nhất
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500">
                      {fl.seat_class} • Ngày {fl.departure_date}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 text-center">
                  <div>
                    <div className="font-extrabold text-base text-slate-900">{fl.departure_time}</div>
                    <div className="text-[11px] text-slate-500">{fl.from_city}</div>
                  </div>
                  <div className="flex flex-col items-center px-2 text-slate-400">
                    <Plane className="w-4 h-4 text-teal-600" />
                    <div className="w-14 h-px bg-slate-300 mt-1" />
                  </div>
                  <div>
                    <div className="font-extrabold text-base text-slate-900">{fl.arrival_time}</div>
                    <div className="text-[11px] text-slate-500">{fl.to_city}</div>
                  </div>
                </div>

                <div className="sm:text-right border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-100">
                  <div className="text-lg font-extrabold text-teal-600">{formatVnd(fl.total_price_vnd)}</div>
                  <div className="text-[11px] text-slate-400">
                    {formatVnd(fl.price_vnd)} / vé × {fl.tickets} khách
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Search History Column */}
        <div className="lg:col-span-4 rounded-3xl bg-white border border-slate-200/80 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
              <History className="w-4 h-4 text-teal-600" /> Lịch sử Tra cứu ({history.length})
            </h2>
            {history.length > 0 && (
              <button
                onClick={handleClearHistory}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:underline"
              >
                <Trash2 className="w-3 h-3" /> Xóa hết
              </button>
            )}
          </div>

          <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
            {history.map((h) => (
              <div key={h.id} className="rounded-xl bg-slate-50 border border-slate-100 p-3 space-y-1 text-xs">
                <div className="font-bold text-slate-800">{h.query_summary}</div>
                <div className="text-slate-600">{h.result_summary}</div>
                <div className="text-[10px] text-slate-400">{h.created_at}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
