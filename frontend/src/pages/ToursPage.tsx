import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  MapPin,
  QrCode,
  ShieldAlert,
  Star,
  Users,
  X,
} from 'lucide-react';
import { apiFetch, formatVnd } from '../api/client';
import { SmartImage } from '../components/SmartImage';
import { useAuth } from '../context/AuthContext';
import type { Tour, TourBooking } from '../types';

export function ToursPage() {
  const { user, showToast } = useAuth();
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState<'catalog' | 'bookings'>('catalog');
  const [tours, setTours] = useState<Tour[]>([]);
  const [bookings, setBookings] = useState<TourBooking[]>([]);
  const [detailTour, setDetailTour] = useState<Tour | null>(null);
  const [bookingTour, setBookingTour] = useState<Tour | null>(null);
  const [checkoutStep, setCheckoutStep] = useState<1 | 2 | 3>(1);
  const [createdBooking, setCreatedBooking] = useState<TourBooking | null>(null);

  const [form, setForm] = useState({
    full_name: user?.name || 'Minh Huy',
    phone_number: user?.phone_number || '0384012896',
    email: user?.email || 'minhhuy.travel@gmail.com',
    id_card: '048204001234',
    address: user?.address || 'Đà Nẵng',
    departure_date: '2026-06-20',
    guests_count: 2,
    payment_method: 'bank_qr' as 'card' | 'bank_qr',
    notes: '',
  });

  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        ...prev,
        full_name: user.name,
        phone_number: user.phone_number,
        email: user.email || prev.email,
        address: user.address || prev.address,
      }));
    }
  }, [user]);

  const loadData = () => {
    apiFetch<Tour[]>('/tours')
      .then((list) => {
        setTours(list);
        const hl = searchParams.get('highlight');
        if (hl) {
          const found = list.find((t) => t.slug === hl);
          if (found) setDetailTour(found);
        }
      })
      .catch(() => {});
    apiFetch<TourBooking[]>('/tours/bookings').then(setBookings).catch(() => {});
  };

  useEffect(() => {
    loadData();
  }, []);

  const startBooking = (tour: Tour) => {
    setDetailTour(null);
    setBookingTour(tour);
    setCheckoutStep(1);
    setCreatedBooking(null);
  };

  const submitBooking = async () => {
    if (!bookingTour) return;
    try {
      const saved = await apiFetch<TourBooking>('/tours/bookings', {
        method: 'POST',
        body: JSON.stringify({
          tour_id: bookingTour.id,
          ...form,
        }),
      });
      setCreatedBooking(saved);
      setCheckoutStep(3);
      showToast('Đặt tour & thanh toán thành công!', 'success');
      apiFetch<TourBooking[]>('/tours/bookings').then(setBookings).catch(() => {});
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Đặt tour thất bại', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Đặt Tour Du lịch Trọn gói</h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Lịch trình minh bạch từng ngày, tính tổng chi phí tự động và thanh toán thẻ / VietQR
          </p>
        </div>

        <div className="inline-flex rounded-xl bg-slate-200/70 p-1 self-start">
          <button
            onClick={() => setTab('catalog')}
            className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
              tab === 'catalog' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Danh mục Tour ({tours.length})
          </button>
          <button
            onClick={() => setTab('bookings')}
            className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
              tab === 'bookings' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Lịch sử Đặt Tour ({bookings.length})
          </button>
        </div>
      </div>

      {tab === 'catalog' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {tours.map((tour) => (
            <div
              key={tour.id}
              className="rounded-3xl bg-white border border-slate-200/80 overflow-hidden shadow-xs hover:shadow-xl transition flex flex-col"
            >
              <div className="relative h-52">
                <SmartImage
                  src={tour.image_url}
                  alt={tour.title}
                  fallbackLabel={tour.city}
                  className="w-full h-full object-cover"
                />
                <span className="absolute top-3 left-3 rounded-full bg-slate-900/80 px-3 py-1 text-[11px] font-semibold text-white">
                  {tour.category}
                </span>
                <span className="absolute top-3 right-3 rounded-full bg-amber-400 text-slate-950 px-2.5 py-1 text-[11px] font-bold flex items-center gap-1">
                  <Star className="w-3 h-3 fill-current" /> {tour.rating}
                </span>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-3 text-xs text-slate-500 font-medium">
                    <span className="inline-flex items-center gap-1 text-teal-600 font-semibold">
                      <MapPin className="w-3.5 h-3.5" /> {tour.city}
                    </span>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> {tour.duration}
                    </span>
                  </div>
                  <h3 className="font-bold text-base text-slate-900 leading-snug">{tour.title}</h3>
                  <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">{tour.summary}</p>
                  <div className="text-[11px] text-slate-400">{tour.departure_from}</div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[11px] text-slate-400">Trọn gói / khách</div>
                    <div className="text-lg font-extrabold text-teal-600">{formatVnd(tour.price_vnd)}</div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setDetailTour(tour)}
                      className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                    >
                      Lịch trình
                    </button>
                    <button
                      onClick={() => startBooking(tour)}
                      className="rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-teal-700 transition"
                    >
                      Đặt ngay
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-3xl bg-white border border-slate-200/80 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                  <th className="py-3.5 px-4">Mã đơn</th>
                  <th className="py-3.5 px-4">Khách hàng</th>
                  <th className="py-3.5 px-4">Tour đã đặt</th>
                  <th className="py-3.5 px-4">Khởi hành</th>
                  <th className="py-3.5 px-4">Số khách</th>
                  <th className="py-3.5 px-4">Tổng thanh toán</th>
                  <th className="py-3.5 px-4">Phương thức</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {bookings.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/80">
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-700">#BK{String(b.id).padStart(4, '0')}</td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900">{b.full_name}</div>
                      <div className="text-slate-500">{b.phone_number}</div>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-800 max-w-xs">{b.tour_title}</td>
                    <td className="py-3.5 px-4 text-slate-600">{b.departure_date}</td>
                    <td className="py-3.5 px-4 font-semibold">{b.guests_count} người</td>
                    <td className="py-3.5 px-4 font-extrabold text-teal-600">{formatVnd(b.total_price_vnd)}</td>
                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 text-emerald-700 px-2.5 py-1 text-[11px] font-bold">
                        <CheckCircle2 className="w-3 h-3" />
                        {b.payment_method === 'bank_qr' ? 'Chuyển khoản QR' : 'Thẻ Quốc tế'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Detailed 3D2N Tour Brochure Modal */}
      {detailTour && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-3xl rounded-3xl bg-white shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="relative h-56 shrink-0">
              <SmartImage src={detailTour.image_url} alt={detailTour.title} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-transparent" />
              <button
                onClick={() => setDetailTour(null)}
                className="absolute top-4 right-4 rounded-full bg-black/40 p-2 text-white hover:bg-black/60"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="absolute bottom-4 left-6 right-6 text-white">
                <span className="rounded-full bg-teal-500 px-3 py-0.5 text-xs font-bold">{detailTour.duration}</span>
                <h2 className="text-xl sm:text-2xl font-extrabold mt-1.5">{detailTour.title}</h2>
                <p className="text-xs text-slate-200 mt-0.5">{detailTour.departure_from}</p>
              </div>
            </div>

            <div className="p-6 overflow-y-auto space-y-6 text-sm">
              <p className="text-slate-600 leading-relaxed">{detailTour.summary}</p>

              {/* Itinerary Timeline */}
              <div className="space-y-3">
                <h3 className="font-extrabold text-slate-900 flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-teal-600" /> Lịch trình Chi tiết
                </h3>
                <div className="space-y-3">
                  {detailTour.itinerary.map((day) => (
                    <div key={day.day} className="rounded-2xl bg-slate-50 border border-slate-200/70 p-4">
                      <div className="font-bold text-teal-700 text-xs uppercase">{day.day}</div>
                      <div className="font-bold text-slate-900 mt-0.5">{day.title}</div>
                      <ul className="mt-2 space-y-1 text-xs text-slate-600 list-disc list-inside">
                        {day.activities.map((act, i) => (
                          <li key={i}>{act}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>

              {/* Included / Excluded */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-2xl bg-emerald-50/60 border border-emerald-200 p-4">
                  <div className="font-bold text-emerald-900 text-xs uppercase mb-2">Giá tour bao gồm</div>
                  <ul className="space-y-1.5 text-xs text-emerald-950">
                    {detailTour.included.map((inc, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{inc}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-2xl bg-rose-50/60 border border-rose-200 p-4">
                  <div className="font-bold text-rose-900 text-xs uppercase mb-2">Không bao gồm</div>
                  <ul className="space-y-1.5 text-xs text-rose-950">
                    {detailTour.excluded.map((exc, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <X className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                        <span>{exc}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Policies */}
              <div className="rounded-2xl bg-amber-50/70 border border-amber-200 p-4 space-y-1.5 text-xs text-amber-950">
                <div className="font-bold flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-amber-600" /> Chính sách Thanh toán &amp; Hoàn hủy
                </div>
                <p>
                  <strong>Thanh toán:</strong> {detailTour.payment_policy}
                </p>
                <p>
                  <strong>Hoàn hủy:</strong> {detailTour.cancellation_policy}
                </p>
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
              <div>
                <div className="text-xs text-slate-500">Đơn giá trọn gói</div>
                <div className="text-xl font-extrabold text-teal-600">{formatVnd(detailTour.price_vnd)} / khách</div>
              </div>
              <button
                onClick={() => startBooking(detailTour)}
                className="rounded-xl bg-teal-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-teal-700 transition"
              >
                Đặt Tour Này Ngay
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3-Step Booking Wizard Modal (Replaces ThongTinKH -> ThongTinKH1..4) */}
      {bookingTour && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-xl rounded-3xl bg-white shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <div className="text-[11px] text-teal-400 font-semibold">
                  Bước {checkoutStep}/3 • Đặt Tour Trực tuyến
                </div>
                <h2 className="text-base font-bold truncate max-w-md">{bookingTour.title}</h2>
              </div>
              <button onClick={() => setBookingTour(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            {checkoutStep === 1 && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setCheckoutStep(2);
                }}
                className="p-6 space-y-3.5 max-h-[80vh] overflow-y-auto"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Họ và tên người đặt</label>
                    <input
                      type="text"
                      value={form.full_name}
                      onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Số điện thoại</label>
                    <input
                      type="tel"
                      value={form.phone_number}
                      onChange={(e) => setForm({ ...form, phone_number: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Email nhận vé điện tử</label>
                    <input
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Số CCCD / Hộ chiếu</label>
                    <input
                      type="text"
                      value={form.id_card}
                      onChange={(e) => setForm({ ...form, id_card: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Địa chỉ liên hệ</label>
                  <input
                    type="text"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Ngày khởi hành</label>
                    <input
                      type="date"
                      value={form.departure_date}
                      onChange={(e) => setForm({ ...form, departure_date: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Số lượng hành khách</label>
                    <div className="relative">
                      <Users className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="number"
                        min={1}
                        max={50}
                        value={form.guests_count}
                        onChange={(e) => setForm({ ...form, guests_count: Math.max(1, Number(e.target.value)) })}
                        className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-sm font-bold"
                        required
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Ghi chú đặc biệt (Ăn chay, phòng view biển...)</label>
                  <input
                    type="text"
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    placeholder="Tùy chọn..."
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>

                <div className="rounded-2xl bg-teal-50 border border-teal-200 p-3.5 flex items-center justify-between">
                  <span className="text-xs font-semibold text-teal-900">
                    Tạm tính ({form.guests_count} khách × {formatVnd(bookingTour.price_vnd)})
                  </span>
                  <span className="text-base font-extrabold text-teal-700">
                    {formatVnd(bookingTour.price_vnd * form.guests_count)}
                  </span>
                </div>

                <button
                  type="submit"
                  className="w-full rounded-xl bg-teal-600 py-2.5 text-sm font-bold text-white hover:bg-teal-700 transition"
                >
                  Tiếp tục Chọn Phương thức Thanh toán
                </button>
              </form>
            )}

            {checkoutStep === 2 && (
              <div className="p-6 space-y-5">
                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 flex items-center justify-between">
                  <div>
                    <div className="text-xs text-slate-500">Tổng số tiền thanh toán</div>
                    <div className="text-2xl font-extrabold text-teal-600">
                      {formatVnd(bookingTour.price_vnd * form.guests_count)}
                    </div>
                  </div>
                  <div className="text-right text-xs text-slate-600">
                    <div className="font-bold">{form.full_name}</div>
                    <div>
                      {form.guests_count} khách • {form.departure_date}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, payment_method: 'bank_qr' })}
                    className={`rounded-2xl border p-4 text-left transition flex items-center gap-3 ${
                      form.payment_method === 'bank_qr'
                        ? 'border-teal-600 bg-teal-50/60 ring-2 ring-teal-500/20'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <QrCode className="w-6 h-6 text-teal-600 shrink-0" />
                    <div>
                      <div className="text-xs font-bold text-slate-900">Chuyển khoản QR</div>
                      <div className="text-[11px] text-slate-500">Xác nhận tự động 24/7</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setForm({ ...form, payment_method: 'card' })}
                    className={`rounded-2xl border p-4 text-left transition flex items-center gap-3 ${
                      form.payment_method === 'card'
                        ? 'border-teal-600 bg-teal-50/60 ring-2 ring-teal-500/20'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <CreditCard className="w-6 h-6 text-indigo-600 shrink-0" />
                    <div>
                      <div className="text-xs font-bold text-slate-900">Thẻ Tín dụng / Ghi nợ</div>
                      <div className="text-[11px] text-slate-500">Visa, Mastercard, JCB</div>
                    </div>
                  </button>
                </div>

                {form.payment_method === 'bank_qr' ? (
                  <div className="rounded-2xl border border-dashed border-teal-300 bg-teal-50/40 p-4 text-center space-y-1.5">
                    <QrCode className="w-16 h-16 text-teal-700 mx-auto" />
                    <div className="text-xs font-bold text-slate-800">TRAVEL AND MAP VIETNAM JSC</div>
                    <div className="text-[11px] text-slate-500">
                      Nội dung CK: <strong className="font-mono text-teal-700">TOUR {form.phone_number}</strong>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <input
                      type="text"
                      defaultValue="4532 •••• •••• 8891"
                      placeholder="Số thẻ tín dụng"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-mono"
                    />
                    <div className="grid grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        defaultValue="08/29"
                        placeholder="MM/YY"
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-mono"
                      />
                      <input
                        type="password"
                        defaultValue="123"
                        placeholder="CVV"
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-mono"
                      />
                    </div>
                  </div>
                )}

                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => setCheckoutStep(1)}
                    className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
                  >
                    Quay lại
                  </button>
                  <button
                    type="button"
                    onClick={submitBooking}
                    className="flex-1 rounded-xl bg-teal-600 py-2.5 text-sm font-bold text-white hover:bg-teal-700 transition"
                  >
                    Xác nhận Thanh toán &amp; Xuất vé
                  </button>
                </div>
              </div>
            )}

            {checkoutStep === 3 && createdBooking && (
              <div className="p-8 text-center space-y-4">
                <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-10 h-10" />
                </div>
                <h3 className="text-xl font-extrabold text-slate-900">Đặt Tour Thành công!</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Mã đặt chỗ <strong className="text-slate-800">#BK{String(createdBooking.id).padStart(4, '0')}</strong> đã được lưu vào hệ thống SQLite.
                </p>
                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 text-left text-xs space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Hành khách:</span>
                    <span className="font-bold">{createdBooking.full_name} ({createdBooking.guests_count} người)</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Khởi hành:</span>
                    <span className="font-bold">{createdBooking.departure_date}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Đã thanh toán:</span>
                    <span className="font-extrabold text-teal-600">{formatVnd(createdBooking.total_price_vnd)}</span>
                  </div>
                </div>
                <div className="flex gap-2 justify-center pt-2">
                  <button
                    onClick={() => {
                      setBookingTour(null);
                      setTab('bookings');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-slate-800"
                  >
                    <FileText className="w-4 h-4" /> Xem danh sách đơn đặt
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
