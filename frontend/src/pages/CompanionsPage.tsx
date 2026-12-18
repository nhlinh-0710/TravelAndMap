import React, { useEffect, useState } from 'react';
import {
  Calendar,
  HeartHandshake,
  MapPin,
  MessageCircle,
  Search,
  Send,
  Sparkles,
  UserCheck,
  UserCog,
  UserPlus,
} from 'lucide-react';
import { apiFetch } from '../api/client';
import { SmartImage } from '../components/SmartImage';
import { useAuth } from '../context/AuthContext';
import type { Companion, CompanionMessage, UserProfile } from '../types';

export function CompanionsPage() {
  const { user, setUser, showToast } = useAuth();
  const [activeTab, setActiveTab] = useState<'liked_you' | 'suggested' | 'friend' | 'me'>('liked_you');

  // Dynamic filters replacing 28 NetBeans JFrames!
  const [cityFilter, setCityFilter] = useState('ALL');
  const [genderFilter, setGenderFilter] = useState('ALL');
  const [ageRangeFilter, setAgeRangeFilter] = useState('ALL');
  const [keyword, setKeyword] = useState('');

  const [companions, setCompanions] = useState<Companion[]>([]);
  const [activeChatFriend, setActiveChatFriend] = useState<Companion | null>(null);
  const [messages, setMessages] = useState<CompanionMessage[]>([]);
  const [chatInput, setChatInput] = useState('');

  // My profile editor state (replaces SettingcuaME)
  const [profileForm, setProfileForm] = useState({
    name: user?.name || 'Minh Huy',
    email: user?.email || 'minhhuy.travel@gmail.com',
    address: user?.address || 'Đà Nẵng',
    age: user?.age || 20,
    gender: (user?.gender || 'Male') as 'Male' | 'Female',
    hobbies: user?.hobbies || 'Thể thao, Xem phim, Nhiếp ảnh',
    bio: user?.bio || 'Sinh viên mê xê dịch và khám phá ẩm thực địa phương.',
  });

  useEffect(() => {
    if (user) {
      setProfileForm({
        name: user.name,
        email: user.email,
        address: user.address,
        age: user.age,
        gender: user.gender,
        hobbies: user.hobbies,
        bio: user.bio,
      });
    }
  }, [user]);

  const loadCompanions = () => {
    if (activeTab === 'me') return;
    const params = new URLSearchParams({ status: activeTab });
    if (cityFilter !== 'ALL') params.set('city', cityFilter);
    if (genderFilter !== 'ALL') params.set('gender', genderFilter);
    if (ageRangeFilter !== 'ALL') params.set('ageRange', ageRangeFilter);
    if (keyword.trim()) params.set('q', keyword.trim());

    apiFetch<Companion[]>(`/companions?${params.toString()}`)
      .then((list) => {
        setCompanions(list);
        if (activeTab === 'friend' && list.length > 0 && !activeChatFriend) {
          setActiveChatFriend(list[0]);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadCompanions();
  }, [activeTab, cityFilter, genderFilter, ageRangeFilter, keyword]);

  useEffect(() => {
    if (!activeChatFriend) return;
    apiFetch<CompanionMessage[]>(`/companions/${activeChatFriend.id}/messages`)
      .then(setMessages)
      .catch(() => {});
  }, [activeChatFriend]);

  const handleConnect = async (comp: Companion) => {
    try {
      const updated = await apiFetch<Companion>(`/companions/${comp.id}/connect`, {
        method: 'POST',
      });
      showToast(`Đã kết nối bạn đồng hành với ${comp.name}!`, 'success');
      setActiveChatFriend(updated);
      setActiveTab('friend');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi kết nối', 'error');
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChatFriend || !chatInput.trim()) return;
    try {
      const created = await apiFetch<CompanionMessage>(`/companions/${activeChatFriend.id}/messages`, {
        method: 'POST',
        body: JSON.stringify({ content: chatInput.trim() }),
      });
      setMessages((prev) => [...prev, created]);
      setChatInput('');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không gửi được tin nhắn', 'error');
    }
  };

  const handleSaveMyProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const phone = user?.phone_number || '0384012896';
    try {
      const updated = await apiFetch<UserProfile>(`/auth/profile/${encodeURIComponent(phone)}`, {
        method: 'PUT',
        body: JSON.stringify(profileForm),
      });
      setUser(updated);
      showToast('Đã cập nhật hồ sơ đồng hành của bạn!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể lưu hồ sơ', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Kết nối Bạn Đồng hành Du lịch</h1>
        <p className="text-xs sm:text-sm text-slate-500">
          Bộ lọc đa chiều thời gian thực (thay thế hoàn toàn 28 màn hình JFrame tĩnh trước đây) kèm trò chuyện trực tiếp
        </p>
      </div>

      {/* Mode Tabs */}
      <div className="flex flex-wrap gap-2 bg-white p-2 rounded-2xl border border-slate-200/80 shadow-xs">
        {[
          { id: 'liked_you', label: 'Muốn ghép đôi với bạn', icon: HeartHandshake },
          { id: 'suggested', label: 'Gợi ý hợp gu', icon: Sparkles },
          { id: 'friend', label: 'Bạn bè & Trò chuyện', icon: MessageCircle },
          { id: 'me', label: 'Hồ sơ của tôi', icon: UserCog },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id as typeof activeTab)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                activeTab === t.id
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Dynamic Multi-Filter Bar */}
      {activeTab !== 'me' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 bg-white p-4 rounded-2xl border border-slate-200/80">
          <div className="lg:col-span-4 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Tìm tên, sở thích, điểm sắp đi..."
              className="w-full rounded-xl border border-slate-200 pl-10 pr-3 py-2 text-sm"
            />
          </div>

          <div className="lg:col-span-3">
            <select
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium"
            >
              <option value="ALL">Mọi tỉnh / thành phố</option>
              <option value="Đà Nẵng">Đà Nẵng (Gần bạn)</option>
              <option value="Hà Nội">Hà Nội</option>
              <option value="TP. Hồ Chí Minh">TP. Hồ Chí Minh</option>
              <option value="OTHER">Tỉnh thành khác</option>
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              value={genderFilter}
              onChange={(e) => setGenderFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium"
            >
              <option value="ALL">Mọi giới tính</option>
              <option value="Male">Nam</option>
              <option value="Female">Nữ</option>
            </select>
          </div>

          <div className="lg:col-span-3">
            <select
              value={ageRangeFilter}
              onChange={(e) => setAgeRangeFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium"
            >
              <option value="ALL">Mọi độ tuổi</option>
              <option value="18-25">Từ 18 – 25 tuổi</option>
              <option value="26-30">Từ 26 – 30 tuổi</option>
              <option value="30+">Trên 30 tuổi</option>
            </select>
          </div>
        </div>
      )}

      {/* DISCOVERY CARDS (Liked You & Suggested) */}
      {(activeTab === 'liked_you' || activeTab === 'suggested') && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {companions.length === 0 ? (
            <div className="col-span-full rounded-3xl bg-white border border-slate-200 p-10 text-center text-sm text-slate-500">
              Không có hồ sơ nào khớp tổ hợp bộ lọc hiện tại. Hãy nới rộng điều kiện tìm kiếm nhé!
            </div>
          ) : (
            companions.map((c) => (
              <div
                key={c.id}
                className="rounded-3xl bg-white border border-slate-200/80 p-5 shadow-xs hover:shadow-lg transition flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center gap-3.5">
                    <SmartImage
                      src={c.avatar_url}
                      alt={c.name}
                      fallbackLabel={c.name}
                      className="w-16 h-16 rounded-2xl object-cover shrink-0"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-extrabold text-base text-slate-900">{c.name}</h3>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                          {c.age}t • {c.gender === 'Male' ? 'Nam' : 'Nữ'}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3.5 h-3.5 text-rose-500" /> {c.city}
                      </div>
                      {c.next_destination && (
                        <div className="text-[11px] font-semibold text-teal-700 flex items-center gap-1 mt-1">
                          <Calendar className="w-3 h-3" /> Sắp đi: {c.next_destination} ({c.travel_dates})
                        </div>
                      )}
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed">{c.bio}</p>

                  <div className="flex flex-wrap gap-1.5">
                    {c.hobbies.split(',').map((hb, idx) => (
                      <span
                        key={idx}
                        className="rounded-full bg-rose-50 text-rose-700 px-2.5 py-0.5 text-[11px] font-semibold"
                      >
                        {hb.trim()}
                      </span>
                    ))}
                  </div>
                </div>

                <button
                  onClick={() => handleConnect(c)}
                  className="w-full rounded-xl bg-slate-900 py-2.5 text-xs font-bold text-white hover:bg-rose-600 transition flex items-center justify-center gap-1.5"
                >
                  <UserPlus className="w-4 h-4" /> Kết bạn &amp; Nhắn tin Đồng hành
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* FRIENDS & REAL-TIME SQLITE CHAT */}
      {activeTab === 'friend' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 rounded-3xl bg-white border border-slate-200/80 p-4 space-y-2 max-h-[540px] overflow-y-auto">
            <div className="text-xs font-extrabold uppercase text-slate-400 px-2 pb-1">
              Bạn đồng hành đã kết nối ({companions.length})
            </div>
            {companions.map((fr) => {
              const selected = activeChatFriend?.id === fr.id;
              return (
                <button
                  key={fr.id}
                  onClick={() => setActiveChatFriend(fr)}
                  className={`w-full rounded-2xl p-3 text-left flex items-center gap-3 transition ${
                    selected ? 'bg-rose-50 border border-rose-200' : 'hover:bg-slate-50'
                  }`}
                >
                  <SmartImage
                    src={fr.avatar_url}
                    alt={fr.name}
                    className="w-11 h-11 rounded-xl object-cover shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-slate-900 truncate">{fr.name}</span>
                      <span className="text-[10px] text-teal-600 font-semibold">{fr.city}</span>
                    </div>
                    <div className="text-[11px] text-slate-500 truncate mt-0.5">
                      {fr.lastMessage ? fr.lastMessage.content : `Điểm hẹn: ${fr.next_destination}`}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-8 rounded-3xl bg-white border border-slate-200/80 flex flex-col h-[540px] overflow-hidden">
            {activeChatFriend ? (
              <>
                <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
                  <div className="flex items-center gap-3">
                    <SmartImage
                      src={activeChatFriend.avatar_url}
                      alt={activeChatFriend.name}
                      className="w-10 h-10 rounded-xl object-cover"
                    />
                    <div>
                      <div className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                        {activeChatFriend.name}
                        <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {activeChatFriend.city} • Kế hoạch: {activeChatFriend.next_destination}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex-1 p-5 space-y-3 overflow-y-auto bg-slate-50/30">
                  {messages.map((m) => (
                    <div
                      key={m.id}
                      className={`flex ${m.sender === 'me' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-md rounded-2xl px-4 py-2.5 text-xs leading-relaxed ${
                          m.sender === 'me'
                            ? 'bg-rose-600 text-white rounded-br-xs'
                            : 'bg-white border border-slate-200 text-slate-800 rounded-bl-xs'
                        }`}
                      >
                        <div>{m.content}</div>
                      </div>
                    </div>
                  ))}
                </div>

                <form
                  onSubmit={handleSendMessage}
                  className="p-3.5 border-t border-slate-100 bg-white flex gap-2"
                >
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder={`Nhắn cho ${activeChatFriend.name} để bàn lịch trình...`}
                    className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-rose-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 transition flex items-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5" /> Gửi
                  </button>
                </form>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-sm text-slate-400">
                Chọn một người bạn bên trái để bắt đầu trò chuyện.
              </div>
            )}
          </div>
        </div>
      )}

      {/* MY PROFILE EDITOR */}
      {activeTab === 'me' && (
        <form
          onSubmit={handleSaveMyProfile}
          className="max-w-2xl rounded-3xl bg-white border border-slate-200/80 p-6 space-y-4 shadow-xs"
        >
          <h2 className="font-extrabold text-base text-slate-900">Hồ sơ Cá nhân &amp; Gu Du lịch của Tôi</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tên hiển thị</label>
              <input
                type="text"
                value={profileForm.name}
                onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Thành phố hiện tại</label>
              <input
                type="text"
                value={profileForm.address}
                onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tuổi</label>
              <input
                type="number"
                min={14}
                max={100}
                value={profileForm.age}
                onChange={(e) => setProfileForm({ ...profileForm, age: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Giới tính</label>
              <select
                value={profileForm.gender}
                onChange={(e) => setProfileForm({ ...profileForm, gender: e.target.value as 'Male' | 'Female' })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              >
                <option value="Male">Nam</option>
                <option value="Female">Nữ</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
              <input
                type="email"
                value={profileForm.email}
                onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Sở thích (phân cách bằng dấu phẩy)</label>
            <input
              type="text"
              value={profileForm.hobbies}
              onChange={(e) => setProfileForm({ ...profileForm, hobbies: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Lời giới thiệu bản thân</label>
            <textarea
              rows={3}
              value={profileForm.bio}
              onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            className="rounded-xl bg-rose-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-rose-700 transition"
          >
            Lưu Hồ sơ Cá nhân
          </button>
        </form>
      )}
    </div>
  );
}
