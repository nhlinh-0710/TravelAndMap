import React, { useEffect, useMemo, useState } from 'react';
import {
  CloudRain,
  CloudSun,
  MapPin,
  MessageSquarePlus,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Star,
  Sun,
  TicketPercent,
  X,
} from 'lucide-react';
import { apiFetch, formatVnd } from '../api/client';
import { SmartImage } from '../components/SmartImage';
import { useAuth } from '../context/AuthContext';
import type { FoodSpot, FoodVoucher } from '../types';

export function FoodGuidePage() {
  const { user, showToast } = useAuth();
  const [spots, setSpots] = useState<FoodSpot[]>([]);
  const [vouchers, setVouchers] = useState<FoodVoucher[]>([]);

  const [weather, setWeather] = useState<'ALL' | 'hot' | 'cold' | 'mild'>('ALL');
  const [category, setCategory] = useState('ALL');
  const [q, setQ] = useState('');
  const [nearbyAddress, setNearbyAddress] = useState('');

  // Cart & Voucher state (replaces giohang.txt & donhang.txt!)
  const [cart, setCart] = useState<Record<number, number>>({});
  const [selectedVoucher, setSelectedVoucher] = useState('');
  const [reviewTarget, setReviewTarget] = useState<FoodSpot | null>(null);
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' });

  const loadSpots = () => {
    const params = new URLSearchParams();
    if (weather !== 'ALL') params.set('weather', weather);
    if (category !== 'ALL') params.set('category', category);
    if (q.trim()) params.set('q', q.trim());
    if (nearbyAddress.trim()) params.set('nearbyAddress', nearbyAddress.trim());

    apiFetch<FoodSpot[]>(`/food/spots?${params.toString()}`)
      .then(setSpots)
      .catch(() => {});
  };

  useEffect(() => {
    loadSpots();
  }, [weather, category, q, nearbyAddress]);

  useEffect(() => {
    apiFetch<FoodVoucher[]>('/food/vouchers').then(setVouchers).catch(() => {});
  }, []);

  const updateCart = (foodId: number, delta: number) => {
    setCart((prev) => {
      const nextQty = (prev[foodId] || 0) + delta;
      if (nextQty <= 0) {
        const copy = { ...prev };
        delete copy[foodId];
        return copy;
      }
      return { ...prev, [foodId]: nextQty };
    });
  };

  const cartSummary = useMemo(() => {
    const items = Object.entries(cart)
      .map(([idStr, qty]) => {
        const spot = spots.find((s) => s.id === Number(idStr));
        return spot ? { spot, qty } : null;
      })
      .filter((x): x is { spot: FoodSpot; qty: number } => x !== null);

    const subtotal = items.reduce((acc, it) => acc + it.spot.price_vnd * it.qty, 0);
    let discount = 0;

    if (selectedVoucher) {
      const v = vouchers.find((vc) => vc.code === selectedVoucher);
      if (v) {
        const eligible =
          v.applicable_category === 'ALL'
            ? subtotal
            : items
                .filter((it) => it.spot.category.toLowerCase() === v.applicable_category.toLowerCase())
                .reduce((acc, it) => acc + it.spot.price_vnd * it.qty, 0);
        if (eligible > 0) {
          discount = Math.min(Math.round((eligible * v.discount_percent) / 100), v.max_discount_vnd);
        }
      }
    }

    return {
      items,
      subtotal,
      discount,
      total: Math.max(0, subtotal - discount),
    };
  }, [cart, spots, selectedVoucher, vouchers]);

  const handleCheckoutOrder = async () => {
    if (cartSummary.items.length === 0) return;
    try {
      await apiFetch('/food/orders', {
        method: 'POST',
        body: JSON.stringify({
          customer_name: user?.name || 'Minh Huy',
          items: cartSummary.items.map((it) => ({
            food_id: it.spot.id,
            quantity: it.qty,
          })),
          voucher_code: selectedVoucher,
        }),
      });
      setCart({});
      showToast(`Đặt món thành công! Đã lưu đơn hàng ${formatVnd(cartSummary.total)} vào CSDL.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể đặt món', 'error');
    }
  };

  const handleAddReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewTarget) return;
    try {
      await apiFetch(`/food/spots/${reviewTarget.id}/reviews`, {
        method: 'POST',
        body: JSON.stringify({
          author_name: user?.name || 'Minh Huy',
          rating: reviewForm.rating,
          comment: reviewForm.comment,
        }),
      });
      showToast('Cảm ơn bạn đã gửi đánh giá quán ăn!', 'success');
      setReviewForm({ rating: 5, comment: '' });
      setReviewTarget(null);
      loadSpots();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi gửi đánh giá', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Ẩm thực Địa phương &amp; Gợi ý theo Thời tiết</h1>
        <p className="text-xs sm:text-sm text-slate-500">
          18 tọa độ ăn uống Đà Nẵng chuẩn bản địa kèm lọc thời tiết, tìm quán gần số nhà, áp mã Voucher &amp; đặt món trực tuyến
        </p>
      </div>

      {/* Weather Smart Mode Buttons */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { id: 'ALL', title: 'Tất cả Món ngon', sub: 'Toàn bộ 18 quán', icon: CloudSun, accent: 'border-slate-300' },
          { id: 'hot', title: 'Trời Nắng Nóng', sub: 'Gợi ý Kem, Sashimi, Mì lạnh', icon: Sun, accent: 'border-amber-400' },
          { id: 'cold', title: 'Trời Mưa Se Lạnh', sub: 'Gợi ý Mì cay, Bún bò, Bánh canh', icon: CloudRain, accent: 'border-sky-400' },
          { id: 'mild', title: 'Thời tiết Dịu Mát', sub: 'Bún đậu, Cơm nhà, Bún mắm', icon: CloudSun, accent: 'border-emerald-400' },
        ].map((w) => {
          const Icon = w.icon;
          const active = weather === w.id;
          return (
            <button
              key={w.id}
              onClick={() => setWeather(w.id as typeof weather)}
              className={`rounded-2xl border p-3.5 text-left transition ${
                active
                  ? 'bg-slate-900 text-white border-slate-900 shadow-md'
                  : `bg-white text-slate-800 hover:${w.accent} border-slate-200`
              }`}
            >
              <Icon className={`w-5 h-5 mb-1.5 ${active ? 'text-teal-400' : 'text-teal-600'}`} />
              <div className="font-bold text-xs sm:text-sm">{w.title}</div>
              <div className={`text-[11px] mt-0.5 ${active ? 'text-slate-300' : 'text-slate-500'}`}>{w.sub}</div>
            </button>
          );
        })}
      </div>

      {/* Discount Vouchers Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {vouchers.map((v) => {
          const applied = selectedVoucher === v.code;
          return (
            <div
              key={v.id}
              className={`rounded-2xl border p-3.5 flex items-center justify-between gap-3 ${
                applied ? 'bg-amber-50 border-amber-400' : 'bg-white border-slate-200/80'
              }`}
            >
              <div className="flex items-start gap-2.5">
                <TicketPercent className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-extrabold text-slate-900">{v.code}</div>
                  <div className="text-[11px] text-slate-600 leading-snug">{v.title}</div>
                </div>
              </div>
              <button
                onClick={() => {
                  setSelectedVoucher(applied ? '' : v.code);
                  showToast(applied ? 'Đã gỡ mã voucher.' : `Đã áp dụng mã ${v.code}!`, 'info');
                }}
                className={`rounded-xl px-3 py-1.5 text-[11px] font-bold shrink-0 transition ${
                  applied ? 'bg-amber-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {applied ? 'Đang dùng' : 'Áp dụng'}
              </button>
            </div>
          );
        })}
      </div>

      {/* Search & Street-Number Proximity Filter */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 bg-white p-4 rounded-2xl border border-slate-200/80">
        <div className="md:col-span-5 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tìm Bún đậu mắm tôm, Mì cay, Sashimi..."
            className="w-full rounded-xl border border-slate-200 pl-10 pr-3 py-2 text-sm"
          />
        </div>
        <div className="md:col-span-4 relative">
          <MapPin className="w-4 h-4 text-teal-600 absolute left-3.5 top-2.5" />
          <input
            type="text"
            value={nearbyAddress}
            onChange={(e) => setNearbyAddress(e.target.value)}
            placeholder="Nhập số nhà/đường gần bạn (VD: 150 Trường Chinh)"
            className="w-full rounded-xl border border-slate-200 pl-10 pr-3 py-2 text-sm"
          />
        </div>
        <div className="md:col-span-3">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium"
          >
            <option value="ALL">Mọi nhóm món</option>
            <option value="Đặc sản">Đặc sản miền Trung</option>
            <option value="Bún đậu">Bún đậu mắm tôm</option>
            <option value="Mì cay">Mì cay Hàn Quốc</option>
            <option value="Kem & Giải khát">Kem &amp; Giải khát</option>
            <option value="Cơm & Nhật">Cơm nhà &amp; Sashimi</option>
          </select>
        </div>
      </div>

      {/* Main Layout: Food Grid + Sticky Cart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {spots.map((spot) => (
            <div
              key={spot.id}
              className="rounded-2xl bg-white border border-slate-200/80 overflow-hidden shadow-xs hover:shadow-md transition flex flex-col"
            >
              <div className="relative h-40">
                <SmartImage
                  src={spot.image_url}
                  alt={spot.name}
                  fallbackLabel={spot.category}
                  className="w-full h-full object-cover"
                />
                <span className="absolute top-2.5 left-2.5 rounded-full bg-slate-900/80 px-2.5 py-0.5 text-[10px] font-bold text-white">
                  {spot.category}
                </span>
                <span className="absolute top-2.5 right-2.5 rounded-full bg-amber-400 text-slate-950 px-2 py-0.5 text-[11px] font-extrabold flex items-center gap-0.5">
                  <Star className="w-3 h-3 fill-current" /> {spot.rating}
                </span>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <h3 className="font-bold text-sm text-slate-900">{spot.name}</h3>
                  <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3 h-3 text-teal-600 shrink-0" />
                    <span className="truncate">{spot.address}</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1.5 line-clamp-2">{spot.description}</p>

                  {spot.reviews.length > 0 && (
                    <div className="mt-2 rounded-xl bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-600 italic truncate">
                      “{spot.reviews[0].comment}” — {spot.reviews[0].author_name}
                    </div>
                  )}
                </div>

                <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-sm font-extrabold text-teal-600">{formatVnd(spot.price_vnd)}</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setReviewTarget(spot)}
                      title="Xem & Viết đánh giá"
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                    >
                      <MessageSquarePlus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => updateCart(spot.id, 1)}
                      className="rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-600 transition flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Thêm món
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Sticky Order Cart */}
        <div className="lg:col-span-4 lg:sticky lg:top-20 rounded-3xl bg-white border border-slate-200/80 p-5 space-y-4 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="font-extrabold text-base text-slate-900 flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-teal-600" /> Giỏ Món Ăn
            </h2>
            <span className="text-xs font-bold text-slate-500">{cartSummary.items.length} món</span>
          </div>

          {cartSummary.items.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">
              Chọn "Thêm món" ở các quán bên trái để tính ưu đãi Voucher và đặt giao tận nơi.
            </p>
          ) : (
            <div className="space-y-3">
              {cartSummary.items.map(({ spot, qty }) => (
                <div key={spot.id} className="flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <div className="font-bold text-slate-800 truncate">{spot.name}</div>
                    <div className="text-slate-500">{formatVnd(spot.price_vnd)}</div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => updateCart(spot.id, -1)}
                      className="rounded-lg bg-slate-100 p-1 hover:bg-slate-200"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-5 text-center font-bold">{qty}</span>
                    <button
                      onClick={() => updateCart(spot.id, 1)}
                      className="rounded-lg bg-slate-100 p-1 hover:bg-slate-200"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}

              <div className="pt-3 border-t border-slate-100 space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-500">
                  <span>Tạm tính:</span>
                  <span>{formatVnd(cartSummary.subtotal)}</span>
                </div>
                {cartSummary.discount > 0 && (
                  <div className="flex justify-between text-emerald-600 font-bold">
                    <span>Voucher ({selectedVoucher}):</span>
                    <span>-{formatVnd(cartSummary.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-extrabold text-slate-900 pt-1">
                  <span>Tổng cộng:</span>
                  <span className="text-teal-600">{formatVnd(cartSummary.total)}</span>
                </div>
              </div>

              <button
                onClick={handleCheckoutOrder}
                className="w-full rounded-xl bg-teal-600 py-2.5 text-sm font-bold text-white hover:bg-teal-700 transition"
              >
                Xác nhận Đặt Món Ngay
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Reviews Modal */}
      {reviewTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-3xl bg-white shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="font-bold text-sm truncate">Đánh giá • {reviewTarget.name}</h3>
              <button onClick={() => setReviewTarget(null)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="space-y-2 max-h-44 overflow-y-auto">
                {reviewTarget.reviews.length === 0 ? (
                  <div className="text-xs text-slate-400">Chưa có nhận xét nào. Hãy là người đầu tiên!</div>
                ) : (
                  reviewTarget.reviews.map((rv) => (
                    <div key={rv.id} className="rounded-xl bg-slate-50 p-3 text-xs space-y-0.5">
                      <div className="flex justify-between font-bold text-slate-800">
                        <span>{rv.author_name}</span>
                        <span className="text-amber-500">{'★'.repeat(rv.rating)}</span>
                      </div>
                      <p className="text-slate-600">{rv.comment}</p>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handleAddReview} className="space-y-3 pt-3 border-t border-slate-100">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700">Chấm điểm:</span>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setReviewForm({ ...reviewForm, rating: st })}
                        className={`text-lg ${st <= reviewForm.rating ? 'text-amber-400' : 'text-slate-300'}`}
                      >
                        ★
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  rows={2}
                  value={reviewForm.comment}
                  onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                  placeholder="Cảm nhận của bạn về hương vị & giá cả..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  required
                />
                <button
                  type="submit"
                  className="w-full rounded-xl bg-teal-600 py-2 text-xs font-bold text-white hover:bg-teal-700"
                >
                  Gửi Đánh giá
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
