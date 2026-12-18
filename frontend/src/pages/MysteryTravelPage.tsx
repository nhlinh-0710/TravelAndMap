import React, { useState } from 'react';
import { CloudSun, Compass, Eye, Gift, MapPin, Sparkles } from 'lucide-react';
import { apiFetch, formatVnd } from '../api/client';
import { SmartImage } from '../components/SmartImage';
import { useAuth } from '../context/AuthContext';
import type { MysteryDestination } from '../types';

const HOBBY_OPTIONS = [
  { id: 'Nature', label: 'Thiên nhiên & Rừng biển' },
  { id: 'Culture', label: 'Văn hóa & Bản địa' },
  { id: 'Food', label: 'Ẩm thực Đặc sản' },
  { id: 'Sport', label: 'Thể thao & Mạo hiểm' },
];

export function MysteryTravelPage() {
  const { showToast } = useAuth();
  const [departureDate, setDepartureDate] = useState('2026-06-12');
  const [returnDate, setReturnDate] = useState('2026-06-15');
  const [budgetTier, setBudgetTier] = useState<'under_3m' | 'under_5m' | '5m_to_10m' | 'over_10m'>('5m_to_10m');
  const [selectedHobbies, setSelectedHobbies] = useState<string[]>(['Nature', 'Food']);
  const [mode, setMode] = useState<'surprise' | 'preview'>('surprise');

  const [loading, setLoading] = useState(false);
  const [unsealed, setUnsealed] = useState(false);
  const [surpriseResult, setSurpriseResult] = useState<{
    id: number;
    teaser_hint: string;
    weather: string;
    hobbies: string[];
    reveal: MysteryDestination;
  } | null>(null);
  const [previewMatches, setPreviewMatches] = useState<MysteryDestination[]>([]);

  const toggleHobby = (id: string) => {
    setSelectedHobbies((prev) => (prev.includes(id) ? prev.filter((h) => h !== id) : [...prev, id]));
  };

  const handleDiscover = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setUnsealed(false);
    try {
      const res = await apiFetch<{
        mode: 'surprise' | 'preview';
        picked: typeof surpriseResult;
        matches?: MysteryDestination[];
      }>('/mystery/discover', {
        method: 'POST',
        body: JSON.stringify({
          departureDate,
          returnDate,
          budgetTier,
          hobbies: selectedHobbies,
          mode,
        }),
      });

      if (res.mode === 'surprise') {
        setSurpriseResult(res.picked);
        setPreviewMatches([]);
      } else {
        setPreviewMatches(res.matches || []);
        setSurpriseResult(null);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể khởi tạo chuyến đi bí ẩn', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Hộp Mù Du Lịch (Mystery Travel)</h1>
        <p className="text-xs sm:text-sm text-slate-500">
          Dành cho tâm hồn thích bất ngờ: chỉ cần chọn ngân sách &amp; sở thích, hệ thống sẽ chọn ngẫu nhiên một hành trình bí mật!
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form */}
        <form
          onSubmit={handleDiscover}
          className="lg:col-span-5 rounded-3xl bg-white border border-slate-200/80 p-6 space-y-4 shadow-xs"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Ngày khởi hành</label>
              <input
                type="date"
                value={departureDate}
                onChange={(e) => setDepartureDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Ngày kết thúc</label>
              <input
                type="date"
                value={returnDate}
                onChange={(e) => setReturnDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Ngân sách tối đa / người</label>
            <select
              value={budgetTier}
              onChange={(e) => setBudgetTier(e.target.value as typeof budgetTier)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-medium"
            >
              <option value="under_3m">Tiết kiệm — Dưới 3.000.000 ₫</option>
              <option value="under_5m">Phổ thông — Dưới 5.000.000 ₫</option>
              <option value="5m_to_10m">Trải nghiệm — Từ 5.000.000 ₫ đến 10.000.000 ₫</option>
              <option value="over_10m">Cao cấp &amp; Quốc tế — Trên 10.000.000 ₫</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">Sở thích ưu tiên</label>
            <div className="grid grid-cols-2 gap-2">
              {HOBBY_OPTIONS.map((h) => {
                const checked = selectedHobbies.includes(h.id);
                return (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => toggleHobby(h.id)}
                    className={`rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                      checked
                        ? 'border-violet-600 bg-violet-50 text-violet-900'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {checked ? '✓ ' : '+ '}
                    {h.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">Cấp độ bí ẩn</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMode('surprise')}
                className={`rounded-xl border p-3 text-left transition ${
                  mode === 'surprise'
                    ? 'border-violet-600 bg-violet-600 text-white'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <div className="text-xs font-bold">Hoàn toàn bất ngờ</div>
                <div className={`text-[11px] mt-0.5 ${mode === 'surprise' ? 'text-violet-100' : 'text-slate-400'}`}>
                  Chỉ nhận gợi ý mật thư
                </div>
              </button>
              <button
                type="button"
                onClick={() => setMode('preview')}
                className={`rounded-xl border p-3 text-left transition ${
                  mode === 'preview'
                    ? 'border-violet-600 bg-violet-600 text-white'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <div className="text-xs font-bold">Biết trước thông tin</div>
                <div className={`text-[11px] mt-0.5 ${mode === 'preview' ? 'text-violet-100' : 'text-slate-400'}`}>
                  Xem toàn bộ điểm khớp
                </div>
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 py-3 text-sm font-bold text-white hover:from-violet-500 hover:to-purple-500 transition flex items-center justify-center gap-2 shadow-md"
          >
            <Sparkles className="w-4 h-4" />
            {loading ? 'Đang rút phong bì bí ẩn...' : 'Khởi tạo Chuyến đi Bí ẩn'}
          </button>
        </form>

        {/* Results */}
        <div className="lg:col-span-7">
          {!surpriseResult && previewMatches.length === 0 ? (
            <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-violet-950 to-slate-900 text-white p-10 text-center space-y-3 shadow-xl">
              <Gift className="w-12 h-12 text-violet-300 mx-auto" />
              <h3 className="text-lg font-extrabold">Phong bì Hành trình đang chờ bạn mở!</h3>
              <p className="text-xs text-slate-300 max-w-md mx-auto leading-relaxed">
                Chọn ngày đi, hạn mức ngân sách và nhấn "Khởi tạo Chuyến đi Bí ẩn" để nhận gợi ý điểm đến ngẫu nhiên phù hợp nhất với cá tính của bạn.
              </p>
            </div>
          ) : null}

          {surpriseResult && (
            <div className="rounded-3xl bg-gradient-to-br from-violet-950 via-slate-900 to-indigo-950 text-white p-7 space-y-6 shadow-xl border border-violet-500/30">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-500/25 border border-violet-400/30 px-3 py-1 text-xs font-bold text-violet-200">
                  <Sparkles className="w-3.5 h-3.5" /> Mật thư Điểm đến Bí ẩn
                </span>
                <span className="text-xs text-violet-300 flex items-center gap-1">
                  <CloudSun className="w-4 h-4" /> {surpriseResult.weather}
                </span>
              </div>

              <blockquote className="text-base sm:text-lg font-semibold italic text-violet-50 leading-relaxed border-l-4 border-violet-400 pl-4">
                “{surpriseResult.teaser_hint}”
              </blockquote>

              <div className="flex flex-wrap gap-2">
                {surpriseResult.hobbies.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-violet-200"
                  >
                    #{tag}
                  </span>
                ))}
              </div>

              {!unsealed ? (
                <button
                  onClick={() => setUnsealed(true)}
                  className="w-full rounded-2xl bg-white text-slate-950 py-3 text-sm font-extrabold hover:bg-violet-100 transition flex items-center justify-center gap-2"
                >
                  <Eye className="w-4 h-4" /> Mở niêm phong xem Điểm đến Thực sự!
                </button>
              ) : (
                <div className="rounded-2xl bg-white text-slate-900 overflow-hidden shadow-lg grid grid-cols-1 sm:grid-cols-12">
                  <SmartImage
                    src={surpriseResult.reveal.image_url}
                    alt={surpriseResult.reveal.name}
                    className="sm:col-span-5 h-48 sm:h-full w-full object-cover"
                  />
                  <div className="sm:col-span-7 p-5 space-y-2">
                    <div className="text-xs font-bold text-violet-600 uppercase flex items-center gap-1">
                      <Compass className="w-3.5 h-3.5" /> {surpriseResult.reveal.country}
                    </div>
                    <h3 className="text-lg font-extrabold text-slate-900">{surpriseResult.reveal.name}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{surpriseResult.reveal.description}</p>
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-xs text-slate-500">Chi phí ước tính:</span>
                      <span className="text-base font-extrabold text-violet-600">
                        {formatVnd(surpriseResult.reveal.estimated_cost_vnd)}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {previewMatches.length > 0 && (
            <div className="space-y-3">
              {previewMatches.map((m) => (
                <div
                  key={m.id}
                  className="rounded-2xl bg-white border border-slate-200/80 p-4 flex flex-col sm:flex-row gap-4"
                >
                  <SmartImage
                    src={m.image_url}
                    alt={m.name}
                    className="w-full sm:w-36 h-32 rounded-xl object-cover shrink-0"
                  />
                  <div className="flex-1 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-violet-600 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" /> {m.country}
                      </span>
                      <span className="text-sm font-extrabold text-teal-600">{formatVnd(m.estimated_cost_vnd)}</span>
                    </div>
                    <h3 className="font-bold text-base text-slate-900">{m.name}</h3>
                    <p className="text-xs text-slate-600">{m.description}</p>
                    <div className="text-[11px] text-slate-500">
                      Thời tiết: <strong>{m.weather}</strong> • Sở thích: <strong>{m.hobbies}</strong>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
