import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Bus,
  Calculator,
  CalendarPlus,
  CalendarRange,
  CloudSun,
  MapPin,
  Plus,
  ThumbsDown,
  ThumbsUp,
  Trash2,
} from 'lucide-react';
import { apiFetch, formatVnd } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { SeasonalGuide, TransportGuide, TripNote, TripScheduleItem } from '../types';

interface BudgetEstimateResponse {
  days: number;
  guests: number;
  roomsCount: number;
  breakdown: {
    livingSubtotal: number;
    accommodationSubtotal: number;
    transportSubtotal: number;
    dailyPerPerson: number;
  };
  totalVnd: number;
}

export function TripPlannerPage() {
  const { user, showToast } = useAuth();
  const [activeTab, setActiveTab] = useState<'schedule' | 'budget' | 'seasonal' | 'transport' | 'notes'>('schedule');

  // 1. Schedule state
  const [schedules, setSchedules] = useState<TripScheduleItem[]>([]);
  const [schedForm, setSchedForm] = useState({
    destination: '',
    arrival_date: '2026-06-15',
    departure_date: '2026-06-17',
    time_slot: '08:00 - 11:30',
    activity: '',
    estimated_cost_vnd: 250000,
  });

  // 2. Budget calculator state
  const [budgetForm, setBudgetForm] = useState({
    durationTier: '2-3 Ngày',
    customDays: 3,
    guestsCount: 2,
    accommodationType: 'Khách Sạn',
    transportType: 'Máy Bay',
  });
  const [budgetResult, setBudgetResult] = useState<BudgetEstimateResponse | null>(null);

  // 3. Seasonal & Transport state
  const [guideCity, setGuideCity] = useState('da-lat');
  const [selectedMonth, setSelectedMonth] = useState<number>(0); // 0 = all 12 months
  const [seasonalList, setSeasonalList] = useState<SeasonalGuide[]>([]);
  const [transportList, setTransportList] = useState<TransportGuide[]>([]);

  // 4. Trip Notes state
  const [notes, setNotes] = useState<TripNote[]>([]);
  const [noteForm, setNoteForm] = useState({
    author_name: user?.name || 'Minh Huy',
    email: user?.email || 'minhhuy.travel@gmail.com',
    location: '',
    content: '',
  });

  useEffect(() => {
    apiFetch<TripScheduleItem[]>('/planner/schedules').then(setSchedules).catch(() => {});
    apiFetch<TripNote[]>('/planner/notes').then(setNotes).catch(() => {});
  }, []);

  useEffect(() => {
    apiFetch<BudgetEstimateResponse>('/planner/estimate-cost', {
      method: 'POST',
      body: JSON.stringify(budgetForm),
    })
      .then(setBudgetResult)
      .catch(() => {});
  }, [budgetForm]);

  useEffect(() => {
    const monthParam = selectedMonth > 0 ? `&month=${selectedMonth}` : '';
    apiFetch<SeasonalGuide[]>(`/planner/seasonal?city=${guideCity}${monthParam}`)
      .then(setSeasonalList)
      .catch(() => {});
    apiFetch<TransportGuide[]>(`/planner/transport?city=${guideCity}`)
      .then(setTransportList)
      .catch(() => {});
  }, [guideCity, selectedMonth]);

  const handleAddSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await apiFetch<TripScheduleItem>('/planner/schedules', {
        method: 'POST',
        body: JSON.stringify(schedForm),
      });
      setSchedules((prev) => [...prev, created]);
      setSchedForm({ ...schedForm, destination: '', activity: '' });
      showToast('Đã lưu hoạt động vào lịch trình!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể lưu lịch trình', 'error');
    }
  };

  const handleDeleteSchedule = async (id: number) => {
    await apiFetch(`/planner/schedules/${id}`, { method: 'DELETE' });
    setSchedules((prev) => prev.filter((s) => s.id !== id));
    showToast('Đã xóa mục lịch trình.', 'info');
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await apiFetch<TripNote>('/planner/notes', {
        method: 'POST',
        body: JSON.stringify(noteForm),
      });
      setNotes((prev) => [created, ...prev]);
      setNoteForm({ ...noteForm, location: '', content: '' });
      showToast('Đã lưu ghi chú hành trình!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể lưu ghi chú', 'error');
    }
  };

  const totalScheduleCost = schedules.reduce((sum, s) => sum + (s.estimated_cost_vnd || 0), 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Trung tâm Hoạch định Chuyến đi (Trip Planner)</h1>
        <p className="text-xs sm:text-sm text-slate-500">
          Gộp 7 màn hình rời rạc trước đây thành bộ công cụ lập kế hoạch, tính chi phí, cẩm nang mùa đẹp &amp; nhật ký đồng bộ
        </p>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap gap-2 bg-white p-2 rounded-2xl border border-slate-200/80 shadow-xs">
        {[
          { id: 'schedule', label: 'Lên Lịch trình', icon: CalendarRange },
          { id: 'budget', label: 'Dự toán Chi phí', icon: Calculator },
          { id: 'seasonal', label: 'Cẩm nang 12 Tháng', icon: CloudSun },
          { id: 'transport', label: 'Phương tiện Di chuyển', icon: Bus },
          { id: 'notes', label: 'Ghi chú Chuyến đi', icon: BookOpen },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id as typeof activeTab)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                activeTab === t.id
                  ? 'bg-teal-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: SCHEDULE BUILDER */}
      {activeTab === 'schedule' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleAddSchedule}
            className="lg:col-span-5 rounded-3xl bg-white border border-slate-200/80 p-6 space-y-4 shadow-xs"
          >
            <h2 className="font-extrabold text-base text-slate-900 flex items-center gap-2">
              <CalendarPlus className="w-5 h-5 text-teal-600" /> Thêm Hoạt động Mới
            </h2>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Điểm đến / Khách sạn</label>
              <input
                type="text"
                value={schedForm.destination}
                onChange={(e) => setSchedForm({ ...schedForm, destination: e.target.value })}
                placeholder="VD: Đồi chè Cầu Đất, Đà Lạt"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Ngày đến</label>
                <input
                  type="date"
                  value={schedForm.arrival_date}
                  onChange={(e) => setSchedForm({ ...schedForm, arrival_date: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Ngày đi</label>
                <input
                  type="date"
                  value={schedForm.departure_date}
                  onChange={(e) => setSchedForm({ ...schedForm, departure_date: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Khung giờ</label>
                <input
                  type="text"
                  value={schedForm.time_slot}
                  onChange={(e) => setSchedForm({ ...schedForm, time_slot: e.target.value })}
                  placeholder="05:00 - 07:30"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Chi phí dự kiến (VND)</label>
                <input
                  type="number"
                  min={0}
                  value={schedForm.estimated_cost_vnd}
                  onChange={(e) => setSchedForm({ ...schedForm, estimated_cost_vnd: Number(e.target.value) })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Hoạt động chi tiết</label>
              <textarea
                rows={2}
                value={schedForm.activity}
                onChange={(e) => setSchedForm({ ...schedForm, activity: e.target.value })}
                placeholder="Săn mây bình minh, uống cà phê gỗ và chụp ảnh đồi chè..."
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
                required
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-teal-600 py-2.5 text-sm font-bold text-white hover:bg-teal-700 transition flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Lưu vào Timeline SQLite
            </button>
          </form>

          <div className="lg:col-span-7 space-y-4">
            <div className="rounded-2xl bg-slate-900 text-white px-5 py-4 flex items-center justify-between">
              <div>
                <div className="text-xs text-slate-300">Timeline đã lưu ({schedules.length} hoạt động)</div>
                <div className="text-sm font-bold">Lưu trữ bền vững trong CSDL (không bị mất khi thoát trang)</div>
              </div>
              <div className="text-right">
                <div className="text-[11px] text-teal-300">Tổng dự chi hoạt động</div>
                <div className="text-lg font-extrabold text-teal-400">{formatVnd(totalScheduleCost)}</div>
              </div>
            </div>

            <div className="space-y-3">
              {schedules.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl bg-white border border-slate-200/80 p-4 flex items-start justify-between gap-4 hover:border-teal-300 transition"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-teal-50 text-teal-700 px-2.5 py-0.5 text-[11px] font-bold">
                        {item.arrival_date} • {item.time_slot}
                      </span>
                      <span className="text-xs font-bold text-slate-500">
                        {formatVnd(item.estimated_cost_vnd)}
                      </span>
                    </div>
                    <h3 className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-teal-600" /> {item.destination}
                    </h3>
                    <p className="text-xs text-slate-600">{item.activity}</p>
                  </div>
                  <button
                    onClick={() => handleDeleteSchedule(item.id)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SMART BUDGET CALCULATOR */}
      {activeTab === 'budget' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 rounded-3xl bg-white border border-slate-200/80 p-6 space-y-4">
            <h2 className="font-extrabold text-base text-slate-900">Thông số Chuyến đi</h2>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Gói thời lượng</label>
                <select
                  value={budgetForm.durationTier}
                  onChange={(e) => {
                    const tier = e.target.value;
                    const mapDays: Record<string, number> = {
                      '2-3 Ngày': 3,
                      '5-7 Ngày': 7,
                      'Trên 10 ngày': 12,
                      '1-3 Tháng': 30,
                    };
                    setBudgetForm({
                      ...budgetForm,
                      durationTier: tier,
                      customDays: mapDays[tier] ?? budgetForm.customDays,
                    });
                  }}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="2-3 Ngày">Ngắn ngày (2-3 Ngày)</option>
                  <option value="5-7 Ngày">Tiêu chuẩn (5-7 Ngày)</option>
                  <option value="Trên 10 ngày">Khám phá sâu (Trên 10 ngày)</option>
                  <option value="1-3 Tháng">Workation (1-3 Tháng)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Số ngày chính xác</label>
                <input
                  type="number"
                  min={1}
                  max={180}
                  value={budgetForm.customDays}
                  onChange={(e) => setBudgetForm({ ...budgetForm, customDays: Math.max(1, Number(e.target.value)) })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Số người tham gia</label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={budgetForm.guestsCount}
                  onChange={(e) => setBudgetForm({ ...budgetForm, guestsCount: Math.max(1, Number(e.target.value)) })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Loại hình lưu trú</label>
                <select
                  value={budgetForm.accommodationType}
                  onChange={(e) => setBudgetForm({ ...budgetForm, accommodationType: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="Resort / Villa riêng">Resort / Villa riêng</option>
                  <option value="Nhà riêng">Căn hộ / Nhà riêng</option>
                  <option value="Khách Sạn">Khách sạn 3-4 sao</option>
                  <option value="Homestay">Homestay bản địa</option>
                  <option value="Nhà Nghỉ">Nhà nghỉ tiết kiệm</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Phương tiện khứ hồi chính</label>
              <select
                value={budgetForm.transportType}
                onChange={(e) => setBudgetForm({ ...budgetForm, transportType: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="Máy Bay">Máy Bay khứ hồi</option>
                <option value="Tàu Lửa">Tàu Hỏa khoang nằm</option>
                <option value="Xe Limousine / Ô tô">Xe Limousine / Ô tô</option>
                <option value="Xe máy">Phượt Xe máy</option>
                <option value="Xe Bus">Xe Bus tiêu chuẩn</option>
              </select>
            </div>
          </div>

          {budgetResult && (
            <div className="lg:col-span-6 rounded-3xl bg-slate-900 text-white p-6 space-y-5 shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div>
                  <div className="text-xs text-teal-400 font-semibold">Tổng Ngân sách Dự kiến</div>
                  <div className="text-3xl font-extrabold mt-1">{formatVnd(budgetResult.totalVnd)}</div>
                </div>
                <div className="text-right text-xs text-slate-300">
                  <div>
                    {budgetResult.days} ngày • {budgetResult.guests} người
                  </div>
                  <div className="text-teal-300 font-semibold mt-0.5">
                    ~{formatVnd(budgetResult.breakdown.dailyPerPerson)} / người / ngày
                  </div>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                {[
                  {
                    label: 'Ăn uống, vé tham quan & trải nghiệm',
                    val: budgetResult.breakdown.livingSubtotal,
                    color: 'bg-teal-400',
                  },
                  {
                    label: `Lưu trú (${budgetResult.roomsCount} phòng × ${budgetResult.days} đêm)`,
                    val: budgetResult.breakdown.accommodationSubtotal,
                    color: 'bg-indigo-400',
                  },
                  {
                    label: `Di chuyển khứ hồi (${budgetForm.transportType})`,
                    val: budgetResult.breakdown.transportSubtotal,
                    color: 'bg-amber-400',
                  },
                ].map((row) => {
                  const pct = Math.round((row.val / Math.max(1, budgetResult.totalVnd)) * 100);
                  return (
                    <div key={row.label} className="space-y-1">
                      <div className="flex justify-between">
                        <span className="text-slate-300">{row.label}</span>
                        <span className="font-bold">
                          {formatVnd(row.val)} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                        <div className={`h-full ${row.color}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: 12-MONTH SEASONAL GUIDE */}
      {activeTab === 'seasonal' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200/80">
            <div className="flex gap-2">
              {[
                { slug: 'da-lat', name: 'Đà Lạt' },
                { slug: 'moc-chau', name: 'Mộc Châu' },
                { slug: 'sapa', name: 'Sa Pa' },
              ].map((c) => (
                <button
                  key={c.slug}
                  onClick={() => setGuideCity(c.slug)}
                  className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                    guideCity === c.slug ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>

            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(Number(e.target.value))}
              className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-700"
            >
              <option value={0}>Xem trọn bộ 12 tháng</option>
              {Array.from({ length: 12 }, (_, idx) => idx + 1).map((m) => (
                <option key={m} value={m}>
                  Tháng {m}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {seasonalList.map((sg) => (
              <div
                key={`${sg.city_slug}-${sg.month}`}
                className="rounded-2xl bg-white border border-slate-200/80 p-5 space-y-2.5 hover:border-teal-400 transition"
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-teal-600 text-white px-3 py-0.5 text-xs font-extrabold">
                    Tháng {sg.month} • {sg.city_name}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500">{sg.weather_summary}</span>
                </div>
                <p className="text-xs font-bold text-slate-900 leading-relaxed">{sg.highlights}</p>
                <div className="text-xs text-slate-600 space-y-1 pt-2 border-t border-slate-100">
                  <div>
                    <strong className="text-slate-800">Điểm gợi ý:</strong> {sg.recommended_spots}
                  </div>
                  <div>
                    <strong className="text-slate-800">Di chuyển:</strong> {sg.recommended_transport}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: TRANSPORT COMPARISON */}
      {activeTab === 'transport' && (
        <div className="space-y-4">
          <div className="flex gap-2">
            {[
              { slug: 'da-lat', name: 'Đà Lạt' },
              { slug: 'moc-chau', name: 'Mộc Châu' },
              { slug: 'sapa', name: 'Sa Pa' },
            ].map((c) => (
              <button
                key={c.slug}
                onClick={() => setGuideCity(c.slug)}
                className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                  guideCity === c.slug ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700'
                }`}
              >
                Phương tiện đi {c.name}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {transportList.map((tr, i) => (
              <div key={i} className="rounded-2xl bg-white border border-slate-200/80 p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-extrabold text-sm text-slate-900">{tr.mode}</h3>
                  <span className="rounded-full bg-teal-50 text-teal-700 px-3 py-1 text-xs font-bold shrink-0">
                    {tr.price_range}
                  </span>
                </div>
                <div className="text-xs text-slate-500 font-medium">Thời gian di chuyển: {tr.duration}</div>
                <div className="space-y-1.5 text-xs pt-2 border-t border-slate-100">
                  <div className="flex items-start gap-2 text-emerald-700">
                    <ThumbsUp className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>{tr.pros}</span>
                  </div>
                  <div className="flex items-start gap-2 text-rose-600">
                    <ThumbsDown className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>{tr.cons}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: TRIP DIARY NOTES */}
      {activeTab === 'notes' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleAddNote}
            className="lg:col-span-5 rounded-3xl bg-white border border-slate-200/80 p-6 space-y-3.5"
          >
            <h2 className="font-extrabold text-base text-slate-900">Lưu Nhật ký &amp; Lưu ý Hành trình</h2>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                value={noteForm.author_name}
                onChange={(e) => setNoteForm({ ...noteForm, author_name: e.target.value })}
                placeholder="Tên của bạn"
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                required
              />
              <input
                type="email"
                value={noteForm.email}
                onChange={(e) => setNoteForm({ ...noteForm, email: e.target.value })}
                placeholder="Email"
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                required
              />
            </div>
            <input
              type="text"
              value={noteForm.location}
              onChange={(e) => setNoteForm({ ...noteForm, location: e.target.value })}
              placeholder="Địa điểm ghi chú (VD: Đèo Hải Vân)"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              required
            />
            <textarea
              rows={3}
              value={noteForm.content}
              onChange={(e) => setNoteForm({ ...noteForm, content: e.target.value })}
              placeholder="Kinh nghiệm bỏ túi, vật dụng cần mang theo..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              required
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-teal-600 py-2.5 text-sm font-bold text-white hover:bg-teal-700 transition"
            >
              Lưu Ghi chú
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {notes.map((n) => (
              <div key={n.id} className="rounded-2xl bg-white border border-slate-200/80 p-4 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-teal-700">{n.location}</span>
                  <span className="text-[11px] text-slate-400">
                    {n.author_name} • {n.created_at}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">{n.content}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
