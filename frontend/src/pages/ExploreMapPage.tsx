import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ExternalLink, Globe, Layers, MapPin, Plus, Search, Star, Users, X } from 'lucide-react';
import { apiFetch, formatVnd } from '../api/client';
import { InteractiveMap, type MapMarkerItem } from '../components/InteractiveMap';
import { SmartImage } from '../components/SmartImage';
import { useAuth } from '../context/AuthContext';
import type { Destination, FoodSpot, Tour } from '../types';

export function ExploreMapPage() {
  const { showToast } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [q, setQ] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'ALL');
  const [layerFilter, setLayerFilter] = useState<'ALL' | 'destination' | 'tour' | 'food'>('ALL');

  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [tours, setTours] = useState<Tour[]>([]);
  const [foodSpots, setFoodSpots] = useState<FoodSpot[]>([]);
  const [focusCoords, setFocusCoords] = useState<{ lat: number; lng: number; zoom?: number } | null>(null);

  // Nominatim global OSM address finder (upgraded OpenStreetMapViewer.java!)
  const [osmQuery, setOsmQuery] = useState('');
  const [osmLoading, setOsmLoading] = useState(false);
  const [osmSearchPin, setOsmSearchPin] = useState<MapMarkerItem | null>(null);

  // Add New Destination Modal (upgraded AddArticle.java!)
  const [showAddModal, setShowAddModal] = useState(false);
  const [newDest, setNewDest] = useState({
    country: 'Việt Nam',
    city: 'Đà Nẵng',
    location_name: '',
    address: '',
    category: 'Nature' as 'Culture' | 'Food' | 'Nature' | 'Adventure',
    description: '',
    price_vnd: 0,
    lat: 16.06,
    lng: 108.22,
    image_url: 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=900&q=80',
  });

  const loadDestinations = () => {
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (category !== 'ALL') params.set('category', category);
    apiFetch<Destination[]>(`/destinations?${params.toString()}`)
      .then(setDestinations)
      .catch(() => {});
  };

  useEffect(() => {
    loadDestinations();
  }, [q, category]);

  useEffect(() => {
    apiFetch<Tour[]>('/tours').then(setTours).catch(() => {});
    apiFetch<FoodSpot[]>('/food/spots').then(setFoodSpots).catch(() => {});
  }, []);

  const markers = useMemo<MapMarkerItem[]>(() => {
    const list: MapMarkerItem[] = [];
    if (layerFilter === 'ALL' || layerFilter === 'destination') {
      destinations.forEach((d) =>
        list.push({
          id: `dest-${d.id}`,
          lat: d.lat,
          lng: d.lng,
          title: d.location_name,
          subtitle: `${d.city}, ${d.country}`,
          badge: `Điểm đến • ${d.category}`,
          priceText: formatVnd(d.price_vnd),
          kind: 'destination',
        })
      );
    }
    if (layerFilter === 'ALL' || layerFilter === 'tour') {
      tours.forEach((t) =>
        list.push({
          id: `tour-${t.id}`,
          lat: t.lat,
          lng: t.lng,
          title: t.title,
          subtitle: t.duration,
          badge: 'Tour trọn gói',
          priceText: formatVnd(t.price_vnd),
          kind: 'tour',
        })
      );
    }
    if (layerFilter === 'ALL' || layerFilter === 'food') {
      foodSpots.forEach((f) =>
        list.push({
          id: `food-${f.id}`,
          lat: f.lat,
          lng: f.lng,
          title: f.name,
          subtitle: f.address,
          badge: `Ẩm thực • ${f.category}`,
          priceText: formatVnd(f.price_vnd),
          kind: 'food',
        })
      );
    }
    if (osmSearchPin) {
      list.push(osmSearchPin);
    }
    return list;
  }, [destinations, tours, foodSpots, layerFilter, osmSearchPin]);

  const handleNominatimSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!osmQuery.trim()) return;
    setOsmLoading(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(osmQuery.trim())}`
      );
      const data = (await res.json()) as Array<{ lat: string; lon: string; display_name: string }>;
      if (data.length > 0) {
        const lat = parseFloat(data[0].lat);
        const lng = parseFloat(data[0].lon);
        setOsmSearchPin({
          id: 'osm-live-pin',
          lat,
          lng,
          title: osmQuery.trim(),
          subtitle: data[0].display_name,
          badge: 'Định vị OpenStreetMap',
          kind: 'search',
        });
        setFocusCoords({ lat, lng, zoom: 14 });
      } else {
        showToast(`Không tìm thấy tọa độ cho "${osmQuery}"`, 'error');
      }
    } catch {
      showToast('Không thể kết nối Nominatim OpenStreetMap.', 'error');
    } finally {
      setOsmLoading(false);
    }
  };

  const handleAddDestination = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await apiFetch<Destination>('/destinations', {
        method: 'POST',
        body: JSON.stringify(newDest),
      });
      showToast(`Đã thêm điểm đến "${created.location_name}" lên bản đồ!`, 'success');
      setShowAddModal(false);
      loadDestinations();
      setFocusCoords({ lat: created.lat, lng: created.lng, zoom: 13 });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi thêm điểm đến', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Bản đồ Trực tuyến &amp; Khám phá Điểm đến</h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Tích hợp OpenStreetMap tương tác đa lớp dữ liệu (Điểm tham quan, Tour &amp; Quán ăn bản địa)
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="self-start inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-teal-700 transition shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Đóng góp Điểm đến Mới
        </button>
      </div>

      {/* Filter & Global OSM Search Bar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
        <div className="lg:col-span-5 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setSearchParams(e.target.value ? { q: e.target.value } : {});
            }}
            placeholder="Lọc điểm đến trong hệ thống (Đà Nẵng, Sa Pa, Hội An...)"
            className="w-full rounded-xl border border-slate-200 pl-10 pr-3.5 py-2 text-sm focus:border-teal-500 focus:outline-none"
          />
        </div>

        <div className="lg:col-span-3">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 focus:border-teal-500 focus:outline-none"
          >
            <option value="ALL">Mọi chủ đề khám phá</option>
            <option value="Nature">Thiên nhiên (Nature)</option>
            <option value="Culture">Văn hóa (Culture)</option>
            <option value="Adventure">Phiêu lưu (Adventure)</option>
            <option value="Food">Ẩm thực (Food)</option>
          </select>
        </div>

        <form onSubmit={handleNominatimSearch} className="lg:col-span-4 flex gap-2">
          <div className="relative flex-1">
            <Globe className="w-4 h-4 text-rose-500 absolute left-3 top-2.5" />
            <input
              type="text"
              value={osmQuery}
              onChange={(e) => setOsmQuery(e.target.value)}
              placeholder="Định vị OSM toàn cầu..."
              className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-sm focus:border-rose-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={osmLoading}
            className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition shrink-0"
          >
            {osmLoading ? '...' : 'Định vị'}
          </button>
        </form>
      </div>

      {/* Split Map + Destination Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Map Column */}
        <div className="lg:col-span-7 lg:sticky lg:top-20 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-white px-4 py-2.5 rounded-2xl border border-slate-200/80">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
              <Layers className="w-4 h-4 text-teal-600" /> Lớp bản đồ:
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'ALL', label: `Tất cả (${markers.length})`, dot: 'bg-slate-700' },
                { id: 'destination', label: 'Điểm đến', dot: 'bg-teal-600' },
                { id: 'tour', label: 'Tour', dot: 'bg-indigo-600' },
                { id: 'food', label: 'Quán ngon', dot: 'bg-orange-600' },
              ].map((layer) => (
                <button
                  key={layer.id}
                  onClick={() => setLayerFilter(layer.id as typeof layerFilter)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition ${
                    layerFilter === layer.id
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full ${layer.dot}`} />
                  {layer.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-3xl overflow-hidden border border-slate-200 shadow-md bg-white">
            <InteractiveMap
              markers={markers}
              focusCoords={focusCoords}
              className="h-[540px] w-full"
            />
          </div>
        </div>

        {/* Destination Cards List */}
        <div className="lg:col-span-5 space-y-3 max-h-[620px] overflow-y-auto pr-1">
          {destinations.length === 0 ? (
            <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-500">
              Không tìm thấy điểm đến phù hợp với bộ lọc hiện tại.
            </div>
          ) : (
            destinations.map((dest) => (
              <div
                key={dest.id}
                onClick={() => setFocusCoords({ lat: dest.lat, lng: dest.lng, zoom: 13 })}
                className="cursor-pointer group rounded-2xl bg-white border border-slate-200/90 p-3.5 hover:border-teal-500 hover:shadow-md transition flex gap-3.5"
              >
                <SmartImage
                  src={dest.image_url}
                  alt={dest.location_name}
                  fallbackLabel={dest.city}
                  className="w-28 h-28 rounded-xl object-cover shrink-0"
                />
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-teal-50 text-teal-700 px-2.5 py-0.5 text-[11px] font-bold">
                        {dest.category}
                      </span>
                      <span className="text-xs font-bold text-amber-500 flex items-center gap-0.5">
                        <Star className="w-3.5 h-3.5 fill-current" /> {dest.rating}
                      </span>
                    </div>
                    <h3 className="font-bold text-sm text-slate-900 mt-1 group-hover:text-teal-600 transition truncate">
                      {dest.location_name}
                    </h3>
                    <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3 h-3 text-teal-600 shrink-0" />
                      <span className="truncate">
                        {dest.city}, {dest.country}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1.5 line-clamp-2">{dest.description}</p>
                  </div>

                  <div className="flex items-center justify-between pt-2 mt-2 border-t border-slate-100">
                    <div className="flex items-center gap-2 text-[11px] text-slate-500">
                      <span className="font-bold text-teal-600 text-xs">{formatVnd(dest.price_vnd)}</span>
                      <span>•</span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="w-3 h-3" /> {dest.people_going} người quan tâm
                      </span>
                    </div>
                    {dest.external_guide_url && (
                      <a
                        href={dest.external_guide_url}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="text-[11px] font-semibold text-indigo-600 hover:underline inline-flex items-center gap-0.5"
                      >
                        Cẩm nang <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Add Destination Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-3xl bg-white shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white">
              <h2 className="text-base font-bold">Thêm Điểm đến Mới lên Bản đồ</h2>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddDestination} className="p-6 space-y-3.5 max-h-[80vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Quốc gia</label>
                  <input
                    type="text"
                    value={newDest.country}
                    onChange={(e) => setNewDest({ ...newDest, country: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Thành phố / Tỉnh</label>
                  <input
                    type="text"
                    value={newDest.city}
                    onChange={(e) => setNewDest({ ...newDest, city: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Tên địa danh</label>
                <input
                  type="text"
                  value={newDest.location_name}
                  onChange={(e) => setNewDest({ ...newDest, location_name: e.target.value })}
                  placeholder="VD: Đèo Hải Vân"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Danh mục</label>
                  <select
                    value={newDest.category}
                    onChange={(e) =>
                      setNewDest({
                        ...newDest,
                        category: e.target.value as 'Culture' | 'Food' | 'Nature' | 'Adventure',
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    <option value="Nature">Nature (Thiên nhiên)</option>
                    <option value="Culture">Culture (Văn hóa)</option>
                    <option value="Adventure">Adventure (Phiêu lưu)</option>
                    <option value="Food">Food (Ẩm thực)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Vé tham quan dự kiến (VND)</label>
                  <input
                    type="number"
                    min={0}
                    value={newDest.price_vnd}
                    onChange={(e) => setNewDest({ ...newDest, price_vnd: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Vĩ độ (Latitude)</label>
                  <input
                    type="number"
                    step="0.0001"
                    value={newDest.lat}
                    onChange={(e) => setNewDest({ ...newDest, lat: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Kinh độ (Longitude)</label>
                  <input
                    type="number"
                    step="0.0001"
                    value={newDest.lng}
                    onChange={(e) => setNewDest({ ...newDest, lng: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Mô tả trải nghiệm</label>
                <textarea
                  rows={3}
                  value={newDest.description}
                  onChange={(e) => setNewDest({ ...newDest, description: e.target.value })}
                  placeholder="Chia sẻ điểm đặc sắc nhất của địa danh này..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-teal-600 py-2.5 text-sm font-bold text-white hover:bg-teal-700 transition"
              >
                Lưu &amp; Ghim lên Bản đồ
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
