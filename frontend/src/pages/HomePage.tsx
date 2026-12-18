import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarRange,
  Compass,
  Gift,
  MapPin,
  Plane,
  Quote,
  Search,
  Star,
  Users,
  UtensilsCrossed,
} from 'lucide-react';
import { apiFetch, formatVnd } from '../api/client';
import { SmartImage } from '../components/SmartImage';
import type { Destination, Tour } from '../types';

const CATEGORIES = [
  { id: 'ALL', label: 'Tất cả' },
  { id: 'Nature', label: 'Thiên nhiên' },
  { id: 'Culture', label: 'Văn hóa - Di sản' },
  { id: 'Adventure', label: 'Phiêu lưu' },
  { id: 'Food', label: 'Ẩm thực' },
];

const QUICK_MODULES = [
  {
    to: '/explore',
    title: 'Bản đồ OpenStreetMap',
    desc: 'Định vị trực quan điểm đến, tour & quán ngon trên bản đồ số.',
    icon: MapPin,
    color: 'from-teal-500 to-emerald-600',
  },
  {
    to: '/planner',
    title: 'Lập lịch & Dự toán Chi phí',
    desc: 'Lên timeline hoạt động, tính ngân sách & cẩm nang 12 tháng.',
    icon: CalendarRange,
    color: 'from-indigo-500 to-blue-600',
  },
  {
    to: '/flights',
    title: 'Theo dõi Giá vé Máy bay',
    desc: 'So sánh chênh lệch hãng bay theo hạng ghế & lưu lịch sử.',
    icon: Plane,
    color: 'from-sky-500 to-cyan-600',
  },
  {
    to: '/mystery',
    title: 'Hộp mù Mystery Travel',
    desc: 'Chọn ngân sách & sở thích để nhận chuyến đi bí ẩn bất ngờ.',
    icon: Gift,
    color: 'from-violet-500 to-purple-600',
  },
  {
    to: '/food',
    title: 'Ẩm thực theo Thời tiết',
    desc: 'Gợi ý món nóng/lạnh, tìm quán gần số nhà & áp mã voucher.',
    icon: UtensilsCrossed,
    color: 'from-orange-500 to-amber-600',
  },
  {
    to: '/companions',
    title: 'Tìm Bạn Đồng hành',
    desc: 'Kết nối phượt thủ cùng điểm đến, lọc đa chiều & chat trực tiếp.',
    icon: Users,
    color: 'from-rose-500 to-pink-600',
  },
];

const TESTIMONIALS = [
  {
    author: 'Emily Trần',
    role: 'Travel Blogger • Đà Nẵng',
    quote:
      'Đà Nẵng thực sự vượt ngoài mong đợi! Từ bình minh biển Mỹ Khê đến thiên đường ẩm thực đường phố và sự hiếu khách tuyệt vời của người dân miền Trung.',
  },
  {
    author: 'Lucas Nguyễn',
    role: 'Nhiếp ảnh gia • Hà Nội',
    quote:
      'Khám phá Hà Nội giống như bước vào một bảo tàng sống động. Sự giao thoa giữa phố cổ rêu phong, hồ Gươm và văn hóa ngàn năm khiến mỗi ngày đều đầy cảm hứng.',
  },
  {
    author: 'Sophia Lê',
    role: 'Digital Nomad • Sài Gòn',
    quote:
      'Năng lượng của Sài Gòn cuốn hút không ngừng! Từ những quán cà phê chung cư cổ ẩn mình đến bến sông lung linh ánh đèn, một thành phố không bao giờ ngủ.',
  },
];

export function HomePage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [suggestions, setSuggestions] = useState<Destination[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [tours, setTours] = useState<Tour[]>([]);
  const [stats, setStats] = useState({ destinations: 14, tours: 6, foodSpots: 18, companions: 22 });

  useEffect(() => {
    apiFetch<Tour[]>('/tours').then((data) => setTours(data.slice(0, 3))).catch(() => {});
    apiFetch<typeof stats>('/destinations/stats').then(setStats).catch(() => {});
  }, []);

  useEffect(() => {
    if (!query.trim()) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(() => {
      apiFetch<Destination[]>(`/destinations?q=${encodeURIComponent(query)}`)
        .then((items) => setSuggestions(items.slice(0, 5)))
        .catch(() => {});
    }, 180);
    return () => clearTimeout(timer);
  }, [query]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (selectedCategory !== 'ALL') params.set('category', selectedCategory);
    navigate(`/explore?${params.toString()}`);
  };

  return (
    <div className="space-y-10">
      {/* Hero Banner */}
      <section className="relative rounded-3xl overflow-hidden bg-slate-900 text-white shadow-xl">
        <div className="absolute inset-0 opacity-40">
          <SmartImage
            src="https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=1600&q=80"
            alt="Vietnam Travel Hero"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-900/75 to-teal-950/60" />

        <div className="relative px-6 py-12 sm:px-12 sm:py-16 max-w-3xl space-y-6">
          <span className="inline-flex items-center gap-2 rounded-full bg-teal-500/20 border border-teal-400/30 px-3.5 py-1 text-xs font-semibold text-teal-300">
            <Compass className="w-3.5 h-3.5" /> Khám phá Việt Nam &amp; Thế giới trên một nền tảng duy nhất
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
            Từ những chuyến đi gần đến hành trình mơ ước
          </h1>
          <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-2xl">
            Tra cứu bản đồ OpenStreetMap, đặt tour trọn gói 3N2Đ, lập lịch trình &amp; chi phí thông minh, săn vé máy bay và kết nối bạn đồng hành hợp gu.
          </p>

          {/* Category Filter Chips */}
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  selectedCategory === cat.id
                    ? 'bg-teal-500 text-white shadow-md shadow-teal-500/30'
                    : 'bg-white/10 text-slate-200 hover:bg-white/20'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Search Bar with Live Autocomplete */}
          <form onSubmit={handleSearchSubmit} className="relative max-w-2xl">
            <div className="flex flex-col sm:flex-row gap-2 bg-white p-2 rounded-2xl shadow-2xl">
              <div className="relative flex-1 flex items-center">
                <Search className="w-4 h-4 text-slate-400 ml-3 shrink-0" />
                <input
                  type="text"
                  value={query}
                  onFocus={() => setShowDropdown(true)}
                  onBlur={() => setTimeout(() => setShowDropdown(false), 180)}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setShowDropdown(true);
                  }}
                  placeholder="Tìm Đà Nẵng, Hội An, Đà Lạt, Sa Pa, Bà Nà Hills..."
                  className="w-full px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 px-6 py-2.5 text-sm font-bold text-white hover:from-teal-500 hover:to-emerald-500 transition flex items-center justify-center gap-2"
              >
                <span>Khám phá ngay</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {showDropdown && suggestions.length > 0 && (
              <div className="absolute left-0 right-0 mt-2 rounded-2xl bg-white shadow-2xl border border-slate-100 overflow-hidden z-30 text-slate-900">
                {suggestions.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onMouseDown={() => navigate(`/explore?q=${encodeURIComponent(item.location_name)}`)}
                    className="w-full px-4 py-3 text-left hover:bg-teal-50 flex items-center justify-between border-b border-slate-50 last:border-none"
                  >
                    <div>
                      <div className="text-sm font-semibold text-slate-900">{item.location_name}</div>
                      <div className="text-xs text-slate-500">
                        {item.city}, {item.country} • {item.category}
                      </div>
                    </div>
                    <span className="text-xs font-bold text-teal-600">{formatVnd(item.price_vnd)}</span>
                  </button>
                ))}
              </div>
            )}
          </form>
        </div>
      </section>

      {/* Live Stats Strip */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Điểm đến Bản đồ', value: `${stats.destinations}+`, sub: 'Tọa độ thực OSM' },
          { label: 'Tour Trọn gói', value: `${stats.tours}`, sub: 'Lịch trình chi tiết' },
          { label: 'Quán ngon Bản địa', value: `${stats.foodSpots}`, sub: 'Kèm ưu đãi Voucher' },
          { label: 'Bạn Đồng hành', value: `${stats.companions}`, sub: 'Sẵn sàng kết nối' },
        ].map((st) => (
          <div key={st.label} className="rounded-2xl bg-white border border-slate-200/80 p-4 shadow-xs">
            <div className="text-2xl font-extrabold text-teal-600">{st.value}</div>
            <div className="text-xs font-bold text-slate-800 mt-0.5">{st.label}</div>
            <div className="text-[11px] text-slate-500">{st.sub}</div>
          </div>
        ))}
      </section>

      {/* Smart Travel Modules Grid */}
      <section className="space-y-4">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">Hệ sinh thái Tiện ích Du lịch</h2>
            <p className="text-xs sm:text-sm text-slate-500">
              Tất cả phân hệ được tái cấu trúc đồng bộ trên một cơ sở dữ liệu duy nhất
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {QUICK_MODULES.map((mod) => {
            const Icon = mod.icon;
            return (
              <Link
                key={mod.to}
                to={mod.to}
                className="group rounded-2xl bg-white border border-slate-200/80 p-5 hover:border-teal-400 hover:shadow-lg transition flex items-start gap-4"
              >
                <div
                  className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${mod.color} text-white flex items-center justify-center shrink-0 shadow-md group-hover:scale-105 transition`}
                >
                  <Icon className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900 group-hover:text-teal-600 transition">
                    {mod.title}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">{mod.desc}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Featured Tours */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">Tour Việt Nam Nổi bật</h2>
            <p className="text-xs sm:text-sm text-slate-500">Lịch trình 3N2Đ trọn gói được yêu thích nhất</p>
          </div>
          <Link
            to="/tours"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-600 hover:text-teal-700"
          >
            Xem tất cả tour <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {tours.map((tour) => (
            <div
              key={tour.id}
              className="rounded-2xl bg-white border border-slate-200/80 overflow-hidden shadow-xs hover:shadow-xl transition flex flex-col"
            >
              <div className="relative h-48">
                <SmartImage
                  src={tour.image_url}
                  alt={tour.title}
                  fallbackLabel={tour.city}
                  className="w-full h-full object-cover"
                />
                <span className="absolute top-3 left-3 rounded-full bg-slate-900/80 backdrop-blur-xs px-3 py-1 text-[11px] font-semibold text-white">
                  {tour.duration}
                </span>
                <span className="absolute top-3 right-3 rounded-full bg-amber-400 text-slate-950 px-2.5 py-1 text-[11px] font-bold flex items-center gap-1">
                  <Star className="w-3 h-3 fill-current" /> {tour.rating}
                </span>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div>
                  <div className="text-xs font-semibold text-teal-600">{tour.city}</div>
                  <h3 className="font-bold text-base text-slate-900 mt-1 line-clamp-2">{tour.title}</h3>
                  <p className="text-xs text-slate-500 mt-2 line-clamp-2 leading-relaxed">{tour.summary}</p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <div>
                    <div className="text-[11px] text-slate-400">Giá trọn gói / khách</div>
                    <div className="text-base font-extrabold text-teal-600">{formatVnd(tour.price_vnd)}</div>
                  </div>
                  <Link
                    to={`/tours?highlight=${tour.slug}`}
                    className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-600 transition"
                  >
                    Xem &amp; Đặt tour
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Testimonials */}
      <section className="space-y-4">
        <h2 className="text-xl font-extrabold text-slate-900">Cảm nhận từ Cộng đồng Du lịch</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {TESTIMONIALS.map((t) => (
            <div key={t.author} className="rounded-2xl bg-white border border-slate-200/80 p-5 space-y-3">
              <Quote className="w-6 h-6 text-teal-500 opacity-60" />
              <p className="text-xs sm:text-sm text-slate-600 italic leading-relaxed">“{t.quote}”</p>
              <div className="pt-2 border-t border-slate-100">
                <div className="text-xs font-bold text-slate-900">{t.author}</div>
                <div className="text-[11px] text-teal-600 font-medium">{t.role}</div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
