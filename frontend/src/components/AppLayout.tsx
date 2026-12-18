import React, { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  ArrowLeftRight,
  CalendarRange,
  CheckCircle2,
  Compass,
  Gift,
  Home,
  LogIn,
  LogOut,
  Map,
  Menu,
  MessageSquareHeart,
  Plane,
  Sparkles,
  Users,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AuthModal } from './AuthModal';

const NAV_ITEMS = [
  { to: '/', label: 'Trang chủ', icon: Home },
  { to: '/explore', label: 'Bản đồ & Khám phá', icon: Map },
  { to: '/tours', label: 'Đặt Tour Trọn gói', icon: Compass },
  { to: '/planner', label: 'Lập lịch & Chi phí', icon: CalendarRange },
  { to: '/flights', label: 'Săn vé Máy bay', icon: Plane },
  { to: '/mystery', label: 'Chuyến đi Bí ẩn', icon: Gift },
  { to: '/food', label: 'Ẩm thực Thời tiết', icon: UtensilsCrossed },
  { to: '/companions', label: 'Bạn Đồng hành', icon: Users },
  { to: '/community', label: 'Cộng đồng Chia sẻ', icon: MessageSquareHeart },
  { to: '/currency', label: 'Đổi Tiền tệ', icon: ArrowLeftRight },
];

export function AppLayout() {
  const { user, openAuthModal, logout, toast } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-slate-900 text-slate-100 border-r border-slate-800 z-30">
        <div className="flex items-center gap-3 px-5 py-5 border-b border-slate-800">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-teal-400 to-emerald-600 flex items-center justify-center shadow-lg shadow-teal-500/20">
            <Compass className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="font-extrabold text-base tracking-tight text-white">Travel &amp; Map</div>
            <div className="text-[11px] text-teal-400 font-medium flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> Smart Travel Suite 2.0
            </div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                    isActive
                      ? 'bg-gradient-to-r from-teal-600 to-emerald-600 text-white shadow-md shadow-teal-950/40'
                      : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800">
          {user ? (
            <div className="rounded-2xl bg-slate-800/80 p-3.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-bold text-white truncate">{user.name}</div>
                <div className="text-[11px] text-slate-400 truncate">
                  {user.address} • {user.phone_number}
                </div>
              </div>
              <button
                onClick={logout}
                title="Đăng xuất"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-700 hover:text-rose-400 transition"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={openAuthModal}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-teal-600 py-2.5 text-xs font-semibold text-white hover:bg-teal-500 transition"
            >
              <LogIn className="w-4 h-4" />
              Đăng nhập OTP
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-950/60" onClick={() => setMobileOpen(false)} />
          <div className="relative w-72 max-w-xs bg-slate-900 text-white flex flex-col z-50">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
              <span className="font-extrabold text-base">Travel &amp; Map</span>
              <button onClick={() => setMobileOpen(false)} className="p-1 text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-3 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                        isActive ? 'bg-teal-600 text-white' : 'text-slate-300 hover:bg-slate-800'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Mobile / Utility Header */}
        <header className="sticky top-0 z-20 bg-white/85 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-8 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-xl border border-slate-200 p-2 text-slate-700 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-xs sm:text-sm text-slate-500 font-medium">
              Nền tảng du lịch thông minh, bản đồ trực tuyến &amp; kết nối hành trình Việt Nam
            </div>
          </div>

          <div className="flex items-center gap-3">
            {user ? (
              <button
                onClick={openAuthModal}
                className="flex items-center gap-2 rounded-full bg-teal-50 border border-teal-200 px-3.5 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100 transition"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                {user.name} ({user.address})
              </button>
            ) : (
              <button
                onClick={openAuthModal}
                className="flex items-center gap-1.5 rounded-full bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 transition"
              >
                <LogIn className="w-3.5 h-3.5" />
                Đăng nhập
              </button>
            )}
          </div>
        </header>

        {/* Global Toast */}
        {toast && (
          <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-2xl bg-slate-900 text-white px-4 py-3 text-xs font-medium shadow-xl border border-slate-700">
            <CheckCircle2
              className={`w-4 h-4 shrink-0 ${
                toast.type === 'error'
                  ? 'text-rose-400'
                  : toast.type === 'info'
                    ? 'text-sky-400'
                    : 'text-emerald-400'
              }`}
            />
            <span>{toast.message}</span>
          </div>
        )}

        <main className="flex-1 px-4 sm:px-8 py-6 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      <AuthModal />
    </div>
  );
}
